"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PLANS } from "@/config/plans";
import { clampToPage, type PageGeometry, type Rect } from "@/features/pdf-tools/shared/utils/coords";
import type { TextRun } from "@/features/pdf-tools/shared/utils/page-objects";
import { inspectPdf } from "@/features/pdf-tools/shared/utils/pdf-document";
import { checkPdfFile, type RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { applyRedactions, RedactError, type RedactProgress } from "../utils/apply-redactions";
import { findMatches, type SearchOptions, type TextMatch } from "../utils/find-text";
import { readDocumentText } from "../utils/read-document-text";
import {
  commit,
  describeRedaction,
  EMPTY_HISTORY,
  hasMatch,
  redo as redoHistory,
  removeRedaction,
  undo as undoHistory,
  updateBox,
  type History,
  type Redaction,
} from "../utils/redactions";

export type RedactFile = {
  id: string;
  file: File;
  status: "checking" | "ready" | "encrypted" | "unreadable";
  pageCount?: number;
};

export type RedactResult = { url: string; fileName: string; pageCount: number; size: number; flattenedPages: number[] };

export type RedactSaveError = { code: "failed" } | { code: "leftover"; pages: readonly number[] };

export type PageMatch = TextMatch & { pageIndex: number };

export type SearchState =
  | { status: "idle" }
  | { status: "searching" }
  | { status: "error" }
  | { status: "done"; query: string; options: SearchOptions; matches: PageMatch[] };

type Phase = "editing" | "processing" | "success";

const FREE_LIMIT = PLANS.free.maxFileBytes;
/** A box added from the keyboard starts this size, in points. */
const NEW_BOX = { width: 120, height: 24 };

let idCounter = 0;
const nextId = (prefix: string) => `${prefix}${++idCounter}-${Date.now().toString(36)}`;

export function redactedFileName(name: string) {
  const base = name.replace(/\.pdf$/i, "") || "document";
  return `${base}-redacted.pdf`;
}

/** A box in the middle of the page, for adding one without dragging. */
export function centredBox({ view }: PageGeometry): Rect {
  const [x0, y0, x1, y1] = view;
  const width = Math.min(NEW_BOX.width, x1 - x0);
  const height = Math.min(NEW_BOX.height, y1 - y0);
  return { x: (x0 + x1 - width) / 2, y: (y0 + y1 - height) / 2, width, height };
}

/** Matches from the current search that aren't marked yet. */
function unmarkedMatches(search: SearchState, redactions: readonly Redaction[]): PageMatch[] {
  return search.status === "done" ? search.matches.filter((m) => !hasMatch(redactions, m.pageIndex, m.rect)) : [];
}

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : word.endsWith("ch") ? `${word}es` : `${word}s`}`;

export function useRedactPdf() {
  const [source, setSource] = useState<RedactFile | null>(null);
  const [rejected, setRejected] = useState<{ name: string; size: number; reason: RejectReason } | null>(null);
  const [history, setHistory] = useState<History>(EMPTY_HISTORY);
  const [pageIndex, setPageIndex] = useState(0);
  const [search, setSearch] = useState<SearchState>({ status: "idle" });
  const [phase, setPhase] = useState<Phase>("editing");
  const [progress, setProgress] = useState<RedactProgress | null>(null);
  const [result, setResult] = useState<RedactResult | null>(null);
  const [saveError, setSaveError] = useState<RedactSaveError | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const urlRef = useRef<string | null>(null);
  const sourceIdRef = useRef<string | null>(null);
  /** The document's text, read once per file on the first search. */
  const textRef = useRef<{ id: string; pages: Promise<TextRun[][]> } | null>(null);

  const releaseResult = useCallback(() => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setResult(null);
  }, []);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      searchAbortRef.current?.abort();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const clearEditing = useCallback(() => {
    searchAbortRef.current?.abort();
    textRef.current = null;
    setHistory(EMPTY_HISTORY);
    setPageIndex(0);
    setSearch({ status: "idle" });
    setSaveError(null);
  }, []);

  const setFile = useCallback(
    async (incoming: Iterable<File>) => {
      const [file] = Array.from(incoming);
      if (!file) return;
      const check = await checkPdfFile(file, FREE_LIMIT);
      if (!check.ok) {
        setRejected({ name: file.name, size: file.size, reason: check.reason });
        setAnnouncement(`${file.name} not added.`);
        return;
      }
      const id = nextId("f");
      sourceIdRef.current = id;
      clearEditing();
      setRejected(null);
      setSource({ id, file, status: "checking" });
      setAnnouncement(`${file.name} added.`);

      const inspection = await inspectPdf(await file.arrayBuffer());
      if (sourceIdRef.current !== id) return;
      setSource((current) =>
        current?.id !== id
          ? current
          : inspection.status === "ready"
            ? { ...current, status: "ready", pageCount: inspection.pageCount }
            : { ...current, status: inspection.status },
      );
    },
    [clearEditing],
  );

  const removeFile = useCallback(() => {
    sourceIdRef.current = null;
    setSource(null);
    clearEditing();
    setAnnouncement("File removed.");
  }, [clearEditing]);

  const redactions = history.present;
  const pageCount = source?.status === "ready" ? (source.pageCount ?? 0) : 0;
  const canSave = phase === "editing" && redactions.length > 0;

  const apply = useCallback((update: (list: Redaction[]) => Redaction[], message: string) => {
    setHistory((current) => commit(current, update(current.present)));
    setSaveError(null);
    setAnnouncement(message);
  }, []);

  const goToPage = useCallback(
    (index: number) => {
      const next = Math.min(Math.max(index, 0), Math.max(pageCount - 1, 0));
      setPageIndex(next);
      setAnnouncement(`Page ${next + 1} of ${pageCount}.`);
    },
    [pageCount],
  );

  /** Adds a box and returns its id. */
  const addBox = useCallback(
    (page: number, rect: Rect, geometry: PageGeometry): string => {
      const id = nextId("b");
      apply(
        (current) => [...current, { kind: "box", id, pageIndex: page, rect: clampToPage(rect, geometry) }],
        `Redaction box added to page ${page + 1}.`,
      );
      return id;
    },
    [apply],
  );

  const changeBox = useCallback(
    (id: string, rect: Rect, geometry: PageGeometry, message: string) => {
      apply((current) => updateBox(current, id, clampToPage(rect, geometry)), message);
    },
    [apply],
  );

  const remove = useCallback(
    (redaction: Redaction) => apply((current) => removeRedaction(current, redaction.id), `${describeRedaction(redaction)} removed.`),
    [apply],
  );

  const runSearch = useCallback(
    async (query: string, options: SearchOptions) => {
      if (!source || source.status !== "ready") return;
      if (!query.trim()) {
        setSearch({ status: "idle" });
        return;
      }
      searchAbortRef.current?.abort();
      const controller = new AbortController();
      searchAbortRef.current = controller;
      setSearch({ status: "searching" });
      if (textRef.current?.id !== source.id) {
        textRef.current = { id: source.id, pages: readDocumentText(source.file) };
      }
      const entry = textRef.current;
      try {
        const pages = await entry.pages;
        if (controller.signal.aborted) return;
        const matches = pages.flatMap((runs, page) => findMatches(query, runs, options).map((match) => ({ ...match, pageIndex: page })));
        setSearch({ status: "done", query: query.trim(), options, matches });
        const pagesHit = new Set(matches.map((m) => m.pageIndex)).size;
        setAnnouncement(matches.length ? `${plural(matches.length, "match")} on ${plural(pagesHit, "page")}.` : "No matches.");
      } catch {
        if (controller.signal.aborted) return;
        // A failed read isn't cached, so the next search tries again.
        if (textRef.current === entry) textRef.current = null;
        setSearch({ status: "error" });
        setAnnouncement("We couldn’t search this file.");
      }
    },
    [source],
  );

  const pendingMatches = unmarkedMatches(search, redactions);

  const redactMatches = useCallback(() => {
    const pending = unmarkedMatches(search, redactions);
    if (search.status !== "done" || pending.length === 0) return;
    const { query, options } = search;
    const added: Redaction[] = pending.map((match) => ({
      kind: "match",
      id: nextId("m"),
      pageIndex: match.pageIndex,
      rect: match.rect,
      term: query,
      options,
      text: match.text,
    }));
    apply((current) => [...current, ...added], `${plural(added.length, "match")} for “${query}” marked for redaction.`);
  }, [apply, search, redactions]);

  const undo = useCallback(() => {
    setHistory(undoHistory);
    setAnnouncement("Undone.");
  }, []);

  const redo = useCallback(() => {
    setHistory(redoHistory);
    setAnnouncement("Redone.");
  }, []);

  const clearAll = useCallback(() => apply(() => [], "All redactions cleared."), [apply]);

  const save = useCallback(async (): Promise<RedactSaveError | null> => {
    if (!canSave || !source) return null;
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("processing");
    setSaveError(null);
    setProgress({ pagesDone: 0, pagesTotal: pageCount });

    try {
      const output = await applyRedactions(await source.file.arrayBuffer(), redactions, {
        signal: controller.signal,
        onProgress: setProgress,
      });
      releaseResult();
      const blob = new Blob([output.bytes.slice().buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setResult({
        url,
        fileName: redactedFileName(source.file.name),
        pageCount: output.pageCount,
        size: blob.size,
        flattenedPages: output.flattenedPages,
      });
      setPhase("success");
      setAnnouncement("Your redacted PDF is ready.");
      return null;
    } catch (error) {
      setPhase("editing");
      if (error instanceof RedactError && error.code === "aborted") {
        setAnnouncement("Redaction cancelled.");
        return null;
      }
      const failure: RedactSaveError =
        error instanceof RedactError && error.code === "leftover" ? { code: "leftover", pages: error.pages } : { code: "failed" };
      setSaveError(failure);
      setAnnouncement("We couldn’t redact this file.");
      return failure;
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  }, [canSave, source, redactions, pageCount, releaseResult]);

  const cancel = useCallback(() => abortRef.current?.abort(), []);

  const backToEditing = useCallback(() => {
    releaseResult();
    setPhase("editing");
  }, [releaseResult]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    releaseResult();
    sourceIdRef.current = null;
    setSource(null);
    setRejected(null);
    clearEditing();
    setPhase("editing");
    setAnnouncement("Cleared. Choose a new PDF to redact.");
  }, [releaseResult, clearEditing]);

  return {
    source,
    rejected,
    redactions,
    pageIndex,
    pageCount,
    search,
    pendingMatches,
    phase,
    progress,
    result,
    saveError,
    canSave,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    announcement,
    freeLimitBytes: FREE_LIMIT,
    setFile,
    removeFile,
    goToPage,
    addBox,
    changeBox,
    remove,
    runSearch,
    redactMatches,
    undo,
    redo,
    clearAll,
    save,
    cancel,
    backToEditing,
    reset,
  };
}

export type RedactController = ReturnType<typeof useRedactPdf>;
