"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PLANS } from "@/config/plans";
import { inspectPdf } from "@/features/pdf-tools/shared/utils/pdf-document";
import { checkPdfFile, type RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import type { CompressionLevel } from "../utils/compression-levels";
import { CompressError, compressPdf, type CompressProgress } from "../utils/compress-pdf";
import { compareSizes, compressedFileName, type SizeComparison } from "../utils/savings";

export type CompressFile = {
  id: string;
  file: File;
  status: "checking" | "ready" | "encrypted" | "unreadable";
  pageCount?: number;
};

export type CompressResult = SizeComparison & {
  url: string;
  fileName: string;
  originalSize: number;
  level: CompressionLevel;
};

type Phase = "editing" | "processing" | "success";

const FREE_LIMIT = PLANS.free.maxFileBytes;

let idCounter = 0;

export function useCompressPdf() {
  const [source, setSource] = useState<CompressFile | null>(null);
  const [rejected, setRejected] = useState<{ name: string; size: number; reason: RejectReason } | null>(null);
  const [level, setLevel] = useState<CompressionLevel>("strong");
  const [phase, setPhase] = useState<Phase>("editing");
  const [progress, setProgress] = useState<CompressProgress | null>(null);
  const [result, setResult] = useState<CompressResult | null>(null);
  const [failed, setFailed] = useState(false);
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
    setFailed(false);
    const check = await checkPdfFile(file, FREE_LIMIT);
    if (!check.ok) {
      setRejected({ name: file.name, size: file.size, reason: check.reason });
      setAnnouncement(`${file.name} not added.`);
      return;
    }
    const id = `c${++idCounter}`;
    sourceIdRef.current = id;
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
  }, []);

  const removeFile = useCallback(() => {
    sourceIdRef.current = null;
    setSource(null);
    setFailed(false);
    setAnnouncement("File removed.");
  }, []);

  const pageCount = source?.status === "ready" ? (source.pageCount ?? 0) : 0;
  const canCompress = phase === "editing" && source?.status === "ready";

  const compress = useCallback(async () => {
    if (!canCompress || !source) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("processing");
    setFailed(false);
    setProgress({ pagesDone: 0, pagesTotal: pageCount });

    try {
      const output = await compressPdf(await source.file.arrayBuffer(), level, {
        signal: controller.signal,
        onProgress: setProgress,
      });
      releaseResult();
      const comparison = compareSizes(source.file.size, output.byteLength);
      // When compression didn't help, offer the untouched original instead.
      const blob = comparison.keptOriginal
        ? source.file
        : new Blob([output.slice().buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setResult({
        ...comparison,
        url,
        fileName: comparison.keptOriginal ? source.file.name : compressedFileName(source.file.name),
        originalSize: source.file.size,
        level,
      });
      setPhase("success");
      setAnnouncement(
        comparison.keptOriginal
          ? "This PDF is already compact. Your original file is ready."
          : `Your PDF is ready, ${comparison.savedPercent}% smaller.`,
      );
    } catch (error) {
      setPhase("editing");
      if (error instanceof CompressError && error.code === "aborted") {
        setAnnouncement("Compression cancelled.");
      } else {
        setFailed(true);
        setAnnouncement("We couldn’t compress this file.");
      }
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  }, [canCompress, source, pageCount, level, releaseResult]);

  const cancel = useCallback(() => abortRef.current?.abort(), []);

  /** Back to the same file to try another level. */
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
    setFailed(false);
    setPhase("editing");
    setAnnouncement("Cleared. Choose a new PDF to compress.");
  }, [releaseResult]);

  return {
    source,
    rejected,
    level,
    pageCount,
    phase,
    progress,
    result,
    failed,
    canCompress,
    announcement,
    freeLimitBytes: FREE_LIMIT,
    setFile,
    removeFile,
    setLevel,
    compress,
    cancel,
    backToEditing,
    reset,
  };
}

export type CompressController = ReturnType<typeof useCompressPdf>;
