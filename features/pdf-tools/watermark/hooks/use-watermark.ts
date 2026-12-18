"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PLANS } from "@/config/plans";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";
import { inspectPdf } from "@/features/pdf-tools/shared/utils/pdf-document";
import { checkPdfFile, type RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { WatermarkError, addWatermark, type WatermarkProgress } from "../utils/add-watermark";
import { detectLogoFormat, type LogoFormat } from "../utils/image-signature";
import {
  LIMITS,
  defaultOptions,
  hasErrors,
  validateOptions,
  watermarkedPageCount,
  type WatermarkKind,
  type WatermarkOptions,
} from "../utils/watermark";

export type WatermarkFile = {
  id: string;
  file: File;
  status: "checking" | "ready" | "encrypted" | "unreadable";
  pageCount?: number;
};

export type WatermarkLogoFile = { file: File; format: LogoFormat; url: string };

export type WatermarkResult = { url: string; fileName: string; pageCount: number; size: number };

type Phase = "editing" | "processing" | "success";

const FREE_LIMIT = PLANS.free.maxFileBytes;

let idCounter = 0;

export function watermarkedFileName(name: string) {
  const base = name.replace(/\.pdf$/i, "") || "document";
  return `${base}-watermarked.pdf`;
}

export function useWatermark() {
  const [source, setSource] = useState<WatermarkFile | null>(null);
  const [rejected, setRejected] = useState<{ name: string; size: number; reason: RejectReason } | null>(null);
  const [logo, setLogo] = useState<WatermarkLogoFile | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [options, setOptions] = useState<WatermarkOptions>(() => defaultOptions(1));
  const [phase, setPhase] = useState<Phase>("editing");
  const [progress, setProgress] = useState<WatermarkProgress | null>(null);
  const [result, setResult] = useState<WatermarkResult | null>(null);
  const [saveError, setSaveError] = useState<"failed" | "bad-image" | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const urlRef = useRef<string | null>(null);
  const logoUrlRef = useRef<string | null>(null);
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
      if (logoUrlRef.current) URL.revokeObjectURL(logoUrlRef.current);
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
    const id = `w${++idCounter}`;
    sourceIdRef.current = id;
    setRejected(null);
    setSource({ id, file, status: "checking" });
    setAnnouncement(`${file.name} added.`);

    const inspection = await inspectPdf(await file.arrayBuffer());
    if (sourceIdRef.current !== id) return;
    if (inspection.status === "ready") {
      // Keep the chosen stamp; only the page range follows the new file.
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
    setSaveError(null);
    setAnnouncement("File removed.");
  }, []);

  const replaceLogo = useCallback((next: WatermarkLogoFile | null) => {
    if (logoUrlRef.current) URL.revokeObjectURL(logoUrlRef.current);
    logoUrlRef.current = next?.url ?? null;
    setLogo(next);
  }, []);

  const setLogoFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      setSaveError(null);
      if (file.size > LIMITS.logoBytes) {
        setLogoError(`${file.name} is ${formatBytes(file.size)}. Use an image up to ${formatBytes(LIMITS.logoBytes)}.`);
        setAnnouncement(`${file.name} not added.`);
        return;
      }
      const format = detectLogoFormat(new Uint8Array(await file.slice(0, 8).arrayBuffer()));
      if (!format) {
        setLogoError(`${file.name} isn’t a PNG or JPG image.`);
        setAnnouncement(`${file.name} not added.`);
        return;
      }
      setLogoError(null);
      replaceLogo({ file, format, url: URL.createObjectURL(file) });
      setAnnouncement(`Logo ${file.name} added.`);
    },
    [replaceLogo],
  );

  const removeLogo = useCallback(() => {
    replaceLogo(null);
    setLogoError(null);
    setAnnouncement("Logo removed.");
  }, [replaceLogo]);

  const pageCount = source?.status === "ready" ? (source.pageCount ?? 0) : 0;
  const errors = validateOptions(options, Math.max(1, pageCount), logo !== null);
  const canSave = phase === "editing" && pageCount > 0 && !hasErrors(errors);

  const updateOptions = useCallback((patch: Partial<WatermarkOptions>) => {
    setOptions((current) => ({ ...current, ...patch }));
  }, []);

  const setKind = useCallback((kind: WatermarkKind) => {
    setOptions((current) => ({ ...current, kind }));
    setSaveError(null);
    setAnnouncement(kind === "logo" ? "Logo watermark selected." : "Text watermark selected.");
  }, []);

  const save = useCallback(async () => {
    if (!canSave || !source) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("processing");
    setSaveError(null);
    setProgress({ pagesDone: 0, pagesTotal: watermarkedPageCount(options) });

    try {
      const bytes = await addWatermark(await source.file.arrayBuffer(), options, {
        logo: options.kind === "logo" && logo ? { bytes: await logo.file.arrayBuffer(), format: logo.format } : undefined,
        signal: controller.signal,
        onProgress: setProgress,
      });
      releaseResult();
      const blob = new Blob([bytes.slice().buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setResult({ url, fileName: watermarkedFileName(source.file.name), pageCount, size: blob.size });
      setPhase("success");
      setAnnouncement("Your watermarked PDF is ready.");
    } catch (error) {
      setPhase("editing");
      if (error instanceof WatermarkError && error.code === "aborted") {
        setAnnouncement("Watermarking cancelled.");
      } else if (error instanceof WatermarkError && error.code === "bad-image") {
        setSaveError("bad-image");
        setAnnouncement("We couldn’t read this logo.");
      } else {
        setSaveError("failed");
        setAnnouncement("We couldn’t watermark this file.");
      }
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  }, [canSave, source, options, logo, pageCount, releaseResult]);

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
    setPhase("editing");
    setAnnouncement("Cleared. Choose a new PDF to watermark.");
  }, [releaseResult]);

  return {
    source,
    rejected,
    logo,
    logoError,
    options,
    errors,
    pageCount,
    phase,
    progress,
    result,
    saveError,
    canSave,
    announcement,
    freeLimitBytes: FREE_LIMIT,
    setFile,
    removeFile,
    setLogoFile,
    removeLogo,
    updateOptions,
    setKind,
    save,
    cancel,
    backToEditing,
    reset,
  };
}

export type WatermarkController = ReturnType<typeof useWatermark>;
