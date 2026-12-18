"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PLANS } from "@/config/plans";
import { inspectPdf } from "@/features/pdf-tools/shared/utils/pdf-document";
import { checkPdfFile, type RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { parseRanges, rangeToIndexes } from "../utils/parse-ranges";
import { partFileName } from "../utils/part-names";
import { SplitError, splitPdf, type SplitProgress } from "../utils/split-pdf";

export type SplitMode = "ranges" | "every" | "pick";

export type SplitFile = {
  id: string;
  file: File;
  status: "checking" | "ready" | "encrypted" | "unreadable";
  pageCount?: number;
};

export type SplitPart = { url: string; fileName: string; pageCount: number; size: number };

type Phase = "editing" | "processing" | "success";

const FREE_LIMIT = PLANS.free.maxFileBytes;

let idCounter = 0;

export function useSplitPdf() {
  const [source, setSource] = useState<SplitFile | null>(null);
  const [rejected, setRejected] = useState<{ name: string; size: number; reason: RejectReason } | null>(null);
  const [mode, setMode] = useState<SplitMode>("ranges");
  const [rangesText, setRangesText] = useState("");
  const [picked, setPicked] = useState<ReadonlySet<number>>(new Set());
  const [phase, setPhase] = useState<Phase>("editing");
  const [progress, setProgress] = useState<SplitProgress | null>(null);
  const [parts, setParts] = useState<SplitPart[]>([]);
  const [splitFailed, setSplitFailed] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const urlsRef = useRef<string[]>([]);
  // The file currently loaded, so a stale inspection never overwrites a newer file.
  const sourceIdRef = useRef<string | null>(null);

  const releaseParts = useCallback(() => {
    for (const url of urlsRef.current) URL.revokeObjectURL(url);
    urlsRef.current = [];
    setParts([]);
  }, []);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      for (const url of urlsRef.current) URL.revokeObjectURL(url);
    },
    [],
  );

  const setFile = useCallback(async (incoming: Iterable<File>) => {
    const [file] = Array.from(incoming);
    if (!file) return;
    setSplitFailed(false);
    const check = await checkPdfFile(file, FREE_LIMIT);
    if (!check.ok) {
      setRejected({ name: file.name, size: file.size, reason: check.reason });
      setAnnouncement(`${file.name} not added.`);
      return;
    }
    const id = `s${++idCounter}`;
    sourceIdRef.current = id;
    setRejected(null);
    setSource({ id, file, status: "checking" });
    setRangesText("");
    setPicked(new Set());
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
  }, []);

  const removeFile = useCallback(() => {
    sourceIdRef.current = null;
    setSource(null);
    setSplitFailed(false);
    setAnnouncement("File removed.");
  }, []);

  const pageCount = source?.status === "ready" ? (source.pageCount ?? 0) : 0;
  const parsed = useMemo(
    () => (mode === "ranges" && rangesText.trim() ? parseRanges(rangesText, pageCount) : null),
    [mode, rangesText, pageCount],
  );

  const groups = useMemo<number[][]>(() => {
    if (pageCount === 0) return [];
    if (mode === "every") return Array.from({ length: pageCount }, (_, i) => [i]);
    if (mode === "pick") return picked.size > 0 ? [[...picked].sort((a, b) => a - b)] : [];
    return parsed?.ok ? parsed.ranges.map(rangeToIndexes) : [];
  }, [pageCount, mode, picked, parsed]);

  const canSplit = phase === "editing" && groups.length > 0;

  const togglePage = useCallback(
    (index: number) => {
      const next = new Set(picked);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      setPicked(next);
      setAnnouncement(`Page ${index + 1} ${next.has(index) ? "selected" : "deselected"}. ${next.size} selected.`);
    },
    [picked],
  );

  const selectAll = useCallback(() => {
    setPicked(new Set(Array.from({ length: pageCount }, (_, i) => i)));
    setAnnouncement(`All ${pageCount} pages selected.`);
  }, [pageCount]);

  const clearSelection = useCallback(() => {
    setPicked(new Set());
    setAnnouncement("Selection cleared.");
  }, []);

  const split = useCallback(async () => {
    if (!canSplit || !source) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("processing");
    setSplitFailed(false);
    setProgress({ pagesDone: 0, pagesTotal: groups.reduce((n, g) => n + g.length, 0), partIndex: 0 });

    try {
      const outputs = await splitPdf(await source.file.arrayBuffer(), groups, {
        signal: controller.signal,
        onProgress: setProgress,
      });
      releaseParts();
      const next = outputs.map((bytes, i) => {
        const blob = new Blob([bytes.slice().buffer], { type: "application/pdf" });
        const url = URL.createObjectURL(blob);
        urlsRef.current.push(url);
        const pages = groups[i] ?? [];
        return { url, fileName: partFileName(source.file.name, pages), pageCount: pages.length, size: blob.size };
      });
      setParts(next);
      setPhase("success");
      setAnnouncement(next.length === 1 ? "Your PDF is ready." : `${next.length} PDFs are ready.`);
    } catch (error) {
      setPhase("editing");
      if (error instanceof SplitError && error.code === "aborted") {
        setAnnouncement("Split cancelled.");
      } else {
        setSplitFailed(true);
        setAnnouncement("We couldn’t split this file.");
      }
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  }, [canSplit, source, groups, releaseParts]);

  const cancel = useCallback(() => abortRef.current?.abort(), []);

  /** Back to editing the same file with the same choices. */
  const backToEditing = useCallback(() => {
    releaseParts();
    setPhase("editing");
  }, [releaseParts]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    releaseParts();
    sourceIdRef.current = null;
    setSource(null);
    setRejected(null);
    setRangesText("");
    setPicked(new Set());
    setSplitFailed(false);
    setPhase("editing");
    setAnnouncement("Cleared. Choose a new PDF to split.");
  }, [releaseParts]);

  return {
    source,
    rejected,
    mode,
    rangesText,
    rangesError: parsed && !parsed.ok ? parsed.error : null,
    ranges: parsed?.ok ? parsed.ranges : [],
    picked,
    groups,
    pageCount,
    phase,
    progress,
    parts,
    splitFailed,
    canSplit,
    announcement,
    freeLimitBytes: FREE_LIMIT,
    setFile,
    removeFile,
    dismissRejected: () => setRejected(null),
    setMode,
    setRangesText,
    togglePage,
    selectAll,
    clearSelection,
    split,
    cancel,
    backToEditing,
    reset,
  };
}

export type SplitController = ReturnType<typeof useSplitPdf>;
