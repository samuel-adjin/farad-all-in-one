"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PLANS } from "@/config/plans";
import { inspectPdf } from "@/features/pdf-tools/shared/utils/pdf-document";
import { checkPdfFile, type RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { JPG_PRESETS, jpgFileName, type JpgQuality } from "../utils/jpg-options";
import { PdfToJpgError, convertPdfToJpg, type PdfToJpgProgress } from "../utils/pdf-to-jpg";

export type PdfSource = {
  id: string;
  file: File;
  status: "checking" | "ready" | "encrypted" | "unreadable";
  pageCount?: number;
};

export type JpgImage = { url: string; fileName: string; pageNumber: number; size: number };

type Phase = "editing" | "processing" | "success";

const FREE_LIMIT = PLANS.free.maxFileBytes;

let idCounter = 0;

export function usePdfToJpg() {
  const [source, setSource] = useState<PdfSource | null>(null);
  const [rejected, setRejected] = useState<{ name: string; size: number; reason: RejectReason } | null>(null);
  const [quality, setQuality] = useState<JpgQuality>("standard");
  const [phase, setPhase] = useState<Phase>("editing");
  const [progress, setProgress] = useState<PdfToJpgProgress | null>(null);
  const [images, setImages] = useState<JpgImage[]>([]);
  const [convertFailed, setConvertFailed] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const urlsRef = useRef<string[]>([]);
  const sourceIdRef = useRef<string | null>(null);

  const releaseImages = useCallback(() => {
    for (const url of urlsRef.current) URL.revokeObjectURL(url);
    urlsRef.current = [];
    setImages([]);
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
    setConvertFailed(false);
    const check = await checkPdfFile(file, FREE_LIMIT);
    if (!check.ok) {
      setRejected({ name: file.name, size: file.size, reason: check.reason });
      setAnnouncement(`${file.name} not added.`);
      return;
    }
    const id = `j${++idCounter}`;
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
    setConvertFailed(false);
    setAnnouncement("File removed.");
  }, []);

  const pageCount = source?.status === "ready" ? (source.pageCount ?? 0) : 0;
  const canConvert = phase === "editing" && pageCount > 0;

  const convert = useCallback(async () => {
    if (!canConvert || !source) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("processing");
    setConvertFailed(false);
    setProgress({ pagesDone: 0, pagesTotal: pageCount });
    const preset = JPG_PRESETS[quality];

    try {
      const pages = await convertPdfToJpg(source.file, {
        dpi: preset.dpi,
        quality: preset.quality,
        signal: controller.signal,
        onProgress: setProgress,
      });
      releaseImages();
      const next = pages.map(({ blob, pageIndex }) => {
        const url = URL.createObjectURL(blob);
        urlsRef.current.push(url);
        return {
          url,
          fileName: jpgFileName(source.file.name, pageIndex, pages.length),
          pageNumber: pageIndex + 1,
          size: blob.size,
        };
      });
      setImages(next);
      setPhase("success");
      setAnnouncement(`${next.length} ${next.length === 1 ? "image is" : "images are"} ready.`);
    } catch (error) {
      setPhase("editing");
      if (error instanceof PdfToJpgError && error.code === "aborted") {
        setAnnouncement("Conversion cancelled.");
      } else {
        setConvertFailed(true);
        setAnnouncement("We couldn’t convert this file.");
      }
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  }, [canConvert, source, pageCount, quality, releaseImages]);

  const cancel = useCallback(() => abortRef.current?.abort(), []);

  const backToEditing = useCallback(() => {
    releaseImages();
    setPhase("editing");
  }, [releaseImages]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    releaseImages();
    sourceIdRef.current = null;
    setSource(null);
    setRejected(null);
    setConvertFailed(false);
    setPhase("editing");
    setAnnouncement("Cleared. Choose a new PDF to convert.");
  }, [releaseImages]);

  return {
    source,
    rejected,
    quality,
    pageCount,
    phase,
    progress,
    images,
    convertFailed,
    canConvert,
    announcement,
    freeLimitBytes: FREE_LIMIT,
    setFile,
    removeFile,
    setQuality,
    convert,
    cancel,
    backToEditing,
    reset,
  };
}

export type PdfToJpgController = ReturnType<typeof usePdfToJpg>;
