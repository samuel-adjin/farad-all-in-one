"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PLANS } from "@/config/plans";
import { inspectPdf } from "@/features/pdf-tools/shared/utils/pdf-document";
import { checkPdfFile, type RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { identityOrder, isReordered, moveIndex, reverseOrder, type PageOrder } from "../utils/page-order";
import { ReorderError, reorderPdf, type ReorderProgress } from "../utils/reorder-pdf";

export type ReorderFile = {
  id: string;
  file: File;
  status: "checking" | "ready" | "encrypted" | "unreadable";
  pageCount?: number;
};

export type ReorderResult = { url: string; fileName: string; pageCount: number; size: number };

type Phase = "editing" | "processing" | "success";

const FREE_LIMIT = PLANS.free.maxFileBytes;
const EMPTY: PageOrder = [];

let idCounter = 0;

export function reorderedFileName(name: string) {
  const base = name.replace(/\.pdf$/i, "") || "document";
  return `${base}-reordered.pdf`;
}

export function useReorderPdf() {
  const [source, setSource] = useState<ReorderFile | null>(null);
  const [rejected, setRejected] = useState<{ name: string; size: number; reason: RejectReason } | null>(null);
  const [order, setOrder] = useState<PageOrder>(EMPTY);
  const [phase, setPhase] = useState<Phase>("editing");
  const [progress, setProgress] = useState<ReorderProgress | null>(null);
  const [result, setResult] = useState<ReorderResult | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const urlRef = useRef<string | null>(null);
  // The file currently loaded, so a stale inspection never overwrites a newer file.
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

  const setFile = useCallback(async (incoming: Iterable<File>) => {
    const [file] = Array.from(incoming);
    if (!file) return;
    setSaveFailed(false);
    const check = await checkPdfFile(file, FREE_LIMIT);
    if (!check.ok) {
      setRejected({ name: file.name, size: file.size, reason: check.reason });
      setAnnouncement(`${file.name} not added.`);
      return;
    }
    const id = `o${++idCounter}`;
    sourceIdRef.current = id;
    setRejected(null);
    setSource({ id, file, status: "checking" });
    setOrder(EMPTY);
    setAnnouncement(`${file.name} added.`);

    const inspection = await inspectPdf(await file.arrayBuffer());
    if (sourceIdRef.current !== id) return;
    if (inspection.status === "ready") setOrder(identityOrder(inspection.pageCount));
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
    setOrder(EMPTY);
    setSaveFailed(false);
    setAnnouncement("File removed.");
  }, []);

  const pageCount = order.length;
  const reordered = isReordered(order);
  const canSave = phase === "editing" && reordered;

  const movePage = useCallback(
    (from: number, to: number) => {
      const next = moveIndex(order, from, to);
      if (next === order) return;
      setOrder(next);
      const original = order[from];
      if (original !== undefined) {
        setAnnouncement(`Page ${original + 1} moved to position ${to + 1} of ${order.length}.`);
      }
    },
    [order],
  );

  const reversePages = useCallback(() => {
    setOrder(reverseOrder(order));
    setAnnouncement("Page order reversed.");
  }, [order]);

  const resetOrder = useCallback(() => {
    setOrder(identityOrder(order.length));
    setAnnouncement("Original page order restored.");
  }, [order.length]);

  const save = useCallback(async () => {
    if (!canSave || !source) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("processing");
    setSaveFailed(false);
    setProgress({ pagesDone: 0, pagesTotal: order.length });

    try {
      const bytes = await reorderPdf(await source.file.arrayBuffer(), order, {
        signal: controller.signal,
        onProgress: setProgress,
      });
      releaseResult();
      const blob = new Blob([bytes.slice().buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setResult({ url, fileName: reorderedFileName(source.file.name), pageCount: order.length, size: blob.size });
      setPhase("success");
      setAnnouncement("Your reordered PDF is ready.");
    } catch (error) {
      setPhase("editing");
      if (error instanceof ReorderError && error.code === "aborted") {
        setAnnouncement("Reorder cancelled.");
      } else {
        setSaveFailed(true);
        setAnnouncement("We couldn’t reorder this file.");
      }
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  }, [canSave, source, order, releaseResult]);

  const cancel = useCallback(() => abortRef.current?.abort(), []);

  /** Back to editing the same file with the same order. */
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
    setOrder(EMPTY);
    setSaveFailed(false);
    setPhase("editing");
    setAnnouncement("Cleared. Choose a new PDF to reorder.");
  }, [releaseResult]);

  return {
    source,
    rejected,
    order,
    pageCount,
    reordered,
    phase,
    progress,
    result,
    saveFailed,
    canSave,
    announcement,
    freeLimitBytes: FREE_LIMIT,
    setFile,
    removeFile,
    movePage,
    reversePages,
    resetOrder,
    save,
    cancel,
    backToEditing,
    reset,
  };
}

export type ReorderController = ReturnType<typeof useReorderPdf>;
