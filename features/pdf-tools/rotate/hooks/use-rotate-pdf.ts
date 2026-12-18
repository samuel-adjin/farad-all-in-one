"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PLANS } from "@/config/plans";
import { inspectPdf } from "@/features/pdf-tools/shared/utils/pdf-document";
import { checkPdfFile, type RejectReason } from "@/features/pdf-tools/shared/utils/validate-pdf";
import { RotateError, rotatePdf, type RotateProgress } from "../utils/rotate-pdf";
import { NO_ROTATIONS, rotateAll, rotateBy, rotationOf, type Rotations } from "../utils/rotation";

export type RotateFile = {
  id: string;
  file: File;
  status: "checking" | "ready" | "encrypted" | "unreadable";
  pageCount?: number;
};

export type RotateResult = { url: string; fileName: string; pageCount: number; size: number };

type Phase = "editing" | "processing" | "success";

const FREE_LIMIT = PLANS.free.maxFileBytes;

let idCounter = 0;

export function rotatedFileName(name: string) {
  const base = name.replace(/\.pdf$/i, "") || "document";
  return `${base}-rotated.pdf`;
}

export function useRotatePdf() {
  const [source, setSource] = useState<RotateFile | null>(null);
  const [rejected, setRejected] = useState<{ name: string; size: number; reason: RejectReason } | null>(null);
  const [rotations, setRotations] = useState<Rotations>(NO_ROTATIONS);
  const [phase, setPhase] = useState<Phase>("editing");
  const [progress, setProgress] = useState<RotateProgress | null>(null);
  const [result, setResult] = useState<RotateResult | null>(null);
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
    const id = `r${++idCounter}`;
    sourceIdRef.current = id;
    setRejected(null);
    setSource({ id, file, status: "checking" });
    setRotations(NO_ROTATIONS);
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
    setRotations(NO_ROTATIONS);
    setSaveFailed(false);
    setAnnouncement("File removed.");
  }, []);

  const pageCount = source?.status === "ready" ? (source.pageCount ?? 0) : 0;
  const changed = rotations.size;
  const canSave = phase === "editing" && changed > 0;

  const rotatePage = useCallback(
    (index: number, delta: number) => {
      const next = rotateBy(rotations, index, delta);
      setRotations(next);
      setAnnouncement(`Page ${index + 1} rotated to ${rotationOf(next, index)}°.`);
    },
    [rotations],
  );

  const rotateEveryPage = useCallback(
    (delta: number) => {
      setRotations(rotateAll(rotations, pageCount, delta));
      setAnnouncement(`All ${pageCount} pages rotated ${delta > 0 ? "right" : "left"}.`);
    },
    [rotations, pageCount],
  );

  const resetRotations = useCallback(() => {
    setRotations(NO_ROTATIONS);
    setAnnouncement("Rotations reset.");
  }, []);

  const save = useCallback(async () => {
    if (!canSave || !source) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("processing");
    setSaveFailed(false);
    setProgress({ pagesDone: 0, pagesTotal: rotations.size });

    try {
      const bytes = await rotatePdf(await source.file.arrayBuffer(), rotations, {
        signal: controller.signal,
        onProgress: setProgress,
      });
      releaseResult();
      const blob = new Blob([bytes.slice().buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setResult({ url, fileName: rotatedFileName(source.file.name), pageCount, size: blob.size });
      setPhase("success");
      setAnnouncement("Your rotated PDF is ready.");
    } catch (error) {
      setPhase("editing");
      if (error instanceof RotateError && error.code === "aborted") {
        setAnnouncement("Rotation cancelled.");
      } else {
        setSaveFailed(true);
        setAnnouncement("We couldn’t rotate this file.");
      }
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  }, [canSave, source, rotations, pageCount, releaseResult]);

  const cancel = useCallback(() => abortRef.current?.abort(), []);

  /** Back to editing the same file with the same rotations. */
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
    setRotations(NO_ROTATIONS);
    setSaveFailed(false);
    setPhase("editing");
    setAnnouncement("Cleared. Choose a new PDF to rotate.");
  }, [releaseResult]);

  return {
    source,
    rejected,
    rotations,
    pageCount,
    changed,
    phase,
    progress,
    result,
    saveFailed,
    canSave,
    announcement,
    freeLimitBytes: FREE_LIMIT,
    setFile,
    removeFile,
    rotatePage,
    rotateEveryPage,
    resetRotations,
    save,
    cancel,
    backToEditing,
    reset,
  };
}

export type RotateController = ReturnType<typeof useRotatePdf>;
