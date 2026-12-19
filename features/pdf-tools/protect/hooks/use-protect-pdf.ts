"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PLANS } from "@/config/plans";
import { inspectPdf } from "@/features/pdf-tools/shared/utils/pdf-document";
import { checkPdfFile, type RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { ProtectError, protectPdf } from "../utils/protect-pdf";
import { defaultOptions, hasErrors, restrictsPermissions, validateOptions, type ProtectOptions } from "../utils/protect-options";

export type ProtectFile = {
  id: string;
  file: File;
  status: "checking" | "ready" | "encrypted" | "unreadable";
  pageCount?: number;
};

export type ProtectResult = { url: string; fileName: string; pageCount: number; size: number; restricted: boolean };

type Phase = "editing" | "processing" | "success";

const FREE_LIMIT = PLANS.free.maxFileBytes;

let idCounter = 0;

export function protectedFileName(name: string) {
  const base = name.replace(/\.pdf$/i, "") || "document";
  return `${base}-protected.pdf`;
}

export function useProtectPdf() {
  const [source, setSource] = useState<ProtectFile | null>(null);
  const [rejected, setRejected] = useState<{ name: string; size: number; reason: RejectReason } | null>(null);
  const [options, setOptions] = useState<ProtectOptions>(defaultOptions);
  const [phase, setPhase] = useState<Phase>("editing");
  const [result, setResult] = useState<ProtectResult | null>(null);
  const [saveError, setSaveError] = useState<"failed" | "bad-password" | null>(null);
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
    setSaveError(null);
    const check = await checkPdfFile(file, FREE_LIMIT);
    if (!check.ok) {
      setRejected({ name: file.name, size: file.size, reason: check.reason });
      setAnnouncement(`${file.name} not added.`);
      return;
    }
    const id = `p${++idCounter}`;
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
    setSaveError(null);
    setAnnouncement("File removed.");
  }, []);

  const pageCount = source?.status === "ready" ? (source.pageCount ?? 0) : 0;
  const errors = validateOptions(options);
  const canSave = phase === "editing" && pageCount > 0 && !hasErrors(errors);

  const updateOptions = useCallback((patch: Partial<ProtectOptions>) => {
    setOptions((current) => ({ ...current, ...patch }));
    setSaveError(null);
  }, []);

  const save = useCallback(async () => {
    if (!canSave || !source) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("processing");
    setSaveError(null);

    try {
      const bytes = await protectPdf(await source.file.arrayBuffer(), options, { signal: controller.signal });
      releaseResult();
      const blob = new Blob([bytes.slice().buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setResult({
        url,
        fileName: protectedFileName(source.file.name),
        pageCount,
        size: blob.size,
        restricted: restrictsPermissions(options),
      });
      // Passwords aren't needed once the file is made; don't keep them in memory.
      setOptions(defaultOptions());
      setPhase("success");
      setAnnouncement("Your protected PDF is ready.");
    } catch (error) {
      setPhase("editing");
      if (error instanceof ProtectError && error.code === "aborted") {
        setAnnouncement("Protecting cancelled.");
      } else if (error instanceof ProtectError && error.code === "bad-password") {
        setSaveError("bad-password");
        setAnnouncement("That password can’t be used.");
      } else {
        setSaveError("failed");
        setAnnouncement("We couldn’t protect this file.");
      }
    } finally {
      abortRef.current = null;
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
    setSaveError(null);
    setOptions(defaultOptions());
    setPhase("editing");
    setAnnouncement("Cleared. Choose a new PDF to protect.");
  }, [releaseResult]);

  return {
    source,
    rejected,
    options,
    errors,
    pageCount,
    phase,
    result,
    saveError,
    canSave,
    announcement,
    freeLimitBytes: FREE_LIMIT,
    setFile,
    removeFile,
    updateOptions,
    save,
    cancel,
    backToEditing,
    reset,
  };
}

export type ProtectController = ReturnType<typeof useProtectPdf>;
