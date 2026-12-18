"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PLANS } from "@/config/plans";
import { inspectPdf } from "@/features/pdf-tools/shared/utils/pdf-document";
import { checkPdfFile, type RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { PageNumbersError, addPageNumbers, type PageNumbersProgress } from "../utils/add-page-numbers";
import {
  DEFAULT_POSITION,
  defaultOptions,
  hasErrors,
  numberedPageCount,
  validateOptions,
  type NumberingMode,
  type NumberingOptions,
} from "../utils/numbering";

export type NumberFile = {
  id: string;
  file: File;
  status: "checking" | "ready" | "encrypted" | "unreadable";
  pageCount?: number;
};

export type NumberResult = { url: string; fileName: string; pageCount: number; size: number };

type Phase = "editing" | "processing" | "success";

const FREE_LIMIT = PLANS.free.maxFileBytes;

let idCounter = 0;

export function numberedFileName(name: string) {
  const base = name.replace(/\.pdf$/i, "") || "document";
  return `${base}-numbered.pdf`;
}

export function usePageNumbers() {
  const [source, setSource] = useState<NumberFile | null>(null);
  const [rejected, setRejected] = useState<{ name: string; size: number; reason: RejectReason } | null>(null);
  const [options, setOptions] = useState<NumberingOptions>(() => defaultOptions(1));
  const [phase, setPhase] = useState<Phase>("editing");
  const [progress, setProgress] = useState<PageNumbersProgress | null>(null);
  const [result, setResult] = useState<NumberResult | null>(null);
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
    const id = `n${++idCounter}`;
    sourceIdRef.current = id;
    setRejected(null);
    setSource({ id, file, status: "checking" });
    setAnnouncement(`${file.name} added.`);

    const inspection = await inspectPdf(await file.arrayBuffer());
    if (sourceIdRef.current !== id) return;
    if (inspection.status === "ready") {
      // Keep the chosen style; only the page range follows the new file.
      setOptions((current) => ({ ...current, firstPage: 1, lastPage: inspection.pageCount }));
    }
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
    setSaveFailed(false);
    setAnnouncement("File removed.");
  }, []);

  const pageCount = source?.status === "ready" ? (source.pageCount ?? 0) : 0;
  const errors = validateOptions(options, Math.max(1, pageCount));
  const canSave = phase === "editing" && pageCount > 0 && !hasErrors(errors);

  const updateOptions = useCallback((patch: Partial<NumberingOptions>) => {
    setOptions((current) => ({ ...current, ...patch }));
  }, []);

  const setMode = useCallback((mode: NumberingMode) => {
    setOptions((current) => ({
      ...current,
      mode,
      // Follow the new mode's usual spot unless the user picked their own.
      position: current.position === DEFAULT_POSITION[current.mode] ? DEFAULT_POSITION[mode] : current.position,
    }));
    setAnnouncement(mode === "bates" ? "Bates numbering selected." : "Simple numbering selected.");
  }, []);

  const save = useCallback(async () => {
    if (!canSave || !source) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("processing");
    setSaveFailed(false);
    setProgress({ pagesDone: 0, pagesTotal: numberedPageCount(options) });

    try {
      const bytes = await addPageNumbers(await source.file.arrayBuffer(), options, {
        signal: controller.signal,
        onProgress: setProgress,
      });
      releaseResult();
      const blob = new Blob([bytes.slice().buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setResult({ url, fileName: numberedFileName(source.file.name), pageCount, size: blob.size });
      setPhase("success");
      setAnnouncement("Your numbered PDF is ready.");
    } catch (error) {
      setPhase("editing");
      if (error instanceof PageNumbersError && error.code === "aborted") {
        setAnnouncement("Numbering cancelled.");
      } else {
        setSaveFailed(true);
        setAnnouncement("We couldn’t number this file.");
      }
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  }, [canSave, source, options, pageCount, releaseResult]);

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
    setSaveFailed(false);
    setPhase("editing");
    setAnnouncement("Cleared. Choose a new PDF to number.");
  }, [releaseResult]);

  return {
    source,
    rejected,
    options,
    errors,
    pageCount,
    phase,
    progress,
    result,
    saveFailed,
    canSave,
    announcement,
    freeLimitBytes: FREE_LIMIT,
    setFile,
    removeFile,
    updateOptions,
    setMode,
    save,
    cancel,
    backToEditing,
    reset,
  };
}

export type PageNumbersController = ReturnType<typeof usePageNumbers>;
