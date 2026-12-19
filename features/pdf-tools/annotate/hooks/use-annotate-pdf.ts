"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PLANS } from "@/config/plans";
import { clampPoint, type PageGeometry, type Point } from "@/features/pdf-tools/shared/utils/coords";
import { inspectPdf } from "@/features/pdf-tools/shared/utils/pdf-document";
import { checkPdfFile, type RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import {
  commit,
  EMPTY_HISTORY,
  HIGHLIGHT_COLORS,
  NOTE_COLOR,
  PEN_COLORS,
  redo as redoHistory,
  removeAnnotation,
  undo as undoHistory,
  updateNote,
  type Annotation,
  type History,
} from "../utils/annotations";
import { AnnotateError, applyAnnotations, type AnnotateProgress } from "../utils/apply-annotations";
import type { HighlightArea } from "../utils/highlight";

export type AnnotateFile = {
  id: string;
  file: File;
  status: "checking" | "ready" | "encrypted" | "unreadable";
  pageCount?: number;
};

export type AnnotateResult = { url: string; fileName: string; pageCount: number; size: number };
export type AnnotateTool = "highlight" | "note" | "draw";

type Phase = "editing" | "processing" | "success";

const FREE_LIMIT = PLANS.free.maxFileBytes;
export const PEN_WIDTHS = [1, 2, 4] as const;

let idCounter = 0;
const nextId = (prefix: string) => `${prefix}${++idCounter}-${Date.now().toString(36)}`;

export function annotatedFileName(name: string) {
  const base = name.replace(/\.pdf$/i, "") || "document";
  return `${base}-annotated.pdf`;
}

const quote = (text: string) => (text.length > 30 ? `${text.slice(0, 30)}…` : text);

export function useAnnotatePdf() {
  const [source, setSource] = useState<AnnotateFile | null>(null);
  const [rejected, setRejected] = useState<{ name: string; size: number; reason: RejectReason } | null>(null);
  const [history, setHistory] = useState<History>(EMPTY_HISTORY);
  const [pageIndex, setPageIndex] = useState(0);
  const [tool, setTool] = useState<AnnotateTool>("highlight");
  const [highlightColor, setHighlightColor] = useState<string>(HIGHLIGHT_COLORS[0].value);
  const [penColor, setPenColor] = useState<string>(PEN_COLORS[0].value);
  const [penWidth, setPenWidth] = useState<number>(PEN_WIDTHS[1]);
  const [phase, setPhase] = useState<Phase>("editing");
  const [progress, setProgress] = useState<AnnotateProgress | null>(null);
  const [result, setResult] = useState<AnnotateResult | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const urlRef = useRef<string | null>(null);
  const sourceIdRef = useRef<string | null>(null);

  const releaseResult = useCallback(() => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setResult(null);
  }, []);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const clearEditing = useCallback(() => {
    setHistory(EMPTY_HISTORY);
    setPageIndex(0);
    setSaveFailed(false);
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

  const annotations = history.present;
  const pageCount = source?.status === "ready" ? (source.pageCount ?? 0) : 0;
  const canSave = phase === "editing" && annotations.length > 0;

  const apply = useCallback((update: (list: Annotation[]) => Annotation[], message: string) => {
    setHistory((current) => commit(current, update(current.present)));
    setSaveFailed(false);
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

  const addHighlight = useCallback(
    (page: number, area: HighlightArea) => {
      apply(
        (current) => [...current, { kind: "highlight", id: nextId("h"), pageIndex: page, quads: area.quads, text: area.text, color: highlightColor }],
        area.text ? `Highlighted “${quote(area.text)}”.` : `Area highlighted on page ${page + 1}.`,
      );
    },
    [apply, highlightColor],
  );

  /** Adds a comment and returns its id so the caller can open it for typing. */
  const addNote = useCallback(
    (page: number, point: Point, geometry: PageGeometry, text = ""): string => {
      const id = nextId("c");
      apply(
        (current) => [...current, { kind: "note", id, pageIndex: page, point: clampPoint(point, geometry), text, color: NOTE_COLOR }],
        `Comment added to page ${page + 1}.`,
      );
      return id;
    },
    [apply],
  );

  /** Changes a comment. Clearing its text removes it. */
  const editNote = useCallback(
    (id: string, text: string) => {
      if (!text.trim()) {
        apply((current) => removeAnnotation(current, id), "Empty comment removed.");
        return;
      }
      apply((current) => updateNote(current, id, { text }), "Comment saved.");
    },
    [apply],
  );

  const moveNote = useCallback(
    (id: string, point: Point, geometry: PageGeometry) => {
      apply((current) => updateNote(current, id, { point: clampPoint(point, geometry) }), "Comment moved.");
    },
    [apply],
  );

  const addInk = useCallback(
    (page: number, stroke: Point[]) => {
      if (stroke.length === 0) return;
      apply(
        (current) => [...current, { kind: "ink", id: nextId("d"), pageIndex: page, strokes: [stroke], color: penColor, width: penWidth }],
        `Drawing added to page ${page + 1}.`,
      );
    },
    [apply, penColor, penWidth],
  );

  const remove = useCallback(
    (id: string, message = "Annotation removed.") => apply((current) => removeAnnotation(current, id), message),
    [apply],
  );

  const undo = useCallback(() => {
    setHistory(undoHistory);
    setAnnouncement("Undone.");
  }, []);

  const redo = useCallback(() => {
    setHistory(redoHistory);
    setAnnouncement("Redone.");
  }, []);

  const clearAll = useCallback(() => apply(() => [], "All annotations cleared."), [apply]);

  const changeTool = useCallback((next: AnnotateTool) => {
    setTool(next);
    setAnnouncement({ highlight: "Highlighter selected.", note: "Comment tool selected.", draw: "Pen selected." }[next]);
  }, []);

  const save = useCallback(async () => {
    if (!canSave || !source) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("processing");
    setSaveFailed(false);
    setProgress({ done: 0, total: annotations.length });

    try {
      const bytes = await applyAnnotations(await source.file.arrayBuffer(), annotations, {
        signal: controller.signal,
        onProgress: setProgress,
      });
      releaseResult();
      const blob = new Blob([bytes.slice().buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setResult({ url, fileName: annotatedFileName(source.file.name), pageCount, size: blob.size });
      setPhase("success");
      setAnnouncement("Your annotated PDF is ready.");
    } catch (error) {
      setPhase("editing");
      if (error instanceof AnnotateError && error.code === "aborted") {
        setAnnouncement("Saving cancelled.");
      } else {
        setSaveFailed(true);
        setAnnouncement("We couldn’t save your annotations.");
      }
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  }, [canSave, source, annotations, pageCount, releaseResult]);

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
    setAnnouncement("Cleared. Choose a new PDF to annotate.");
  }, [releaseResult, clearEditing]);

  return {
    source,
    rejected,
    annotations,
    pageIndex,
    pageCount,
    tool,
    highlightColor,
    penColor,
    penWidth,
    phase,
    progress,
    result,
    saveFailed,
    canSave,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    announcement,
    freeLimitBytes: FREE_LIMIT,
    setFile,
    removeFile,
    goToPage,
    setTool: changeTool,
    setHighlightColor,
    setPenColor,
    setPenWidth,
    addHighlight,
    addNote,
    editNote,
    moveNote,
    addInk,
    remove,
    undo,
    redo,
    clearAll,
    save,
    cancel,
    backToEditing,
    reset,
  };
}

export type AnnotateController = ReturnType<typeof useAnnotatePdf>;
