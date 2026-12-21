"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useImageSource } from "@/features/image-tools/shared/hooks/use-image-source";
import { encodeImage } from "@/features/image-tools/shared/utils/canvas-encode";
import { FitAbortedError, fitToSize } from "@/features/image-tools/shared/utils/fit-to-size";
import { formatInfo, outputFileName, type OutputFormat } from "@/features/image-tools/shared/utils/image-file";
import { KB, resolveSize, type Dimensions } from "../utils/target-size";

export type ResizeDefaults = {
  targetKb?: number;
  width?: number;
  height?: number;
  format?: OutputFormat;
};

export type ResizeResult = {
  url: string;
  fileName: string;
  size: number;
  width: number;
  height: number;
  /** Set when a target size was asked for. */
  target?: { bytes: number; reached: boolean };
};

const DEFAULT_QUALITY = 0.92;

export function useResizeImage(defaults: ResizeDefaults = {}) {
  const image = useImageSource();
  const [targetKb, setTargetKb] = useState<number | null>(defaults.targetKb ?? null);
  const [dimensions, setDimensions] = useState<Dimensions>({
    width: defaults.width ?? null,
    height: defaults.height ?? null,
    keepRatio: !(defaults.width && defaults.height),
  });
  const [format, setFormat] = useState<OutputFormat>(defaults.format ?? "jpeg");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ResizeResult | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const urlRef = useRef<string | null>(null);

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

  const source = image.source;

  const run = useCallback(async () => {
    if (!source || busy) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    setFailed(null);
    releaseResult();
    try {
      const base = resolveSize(source, dimensions);
      let blob: Blob;
      let size = base;
      let target: ResizeResult["target"];
      if (targetKb) {
        const bytes = targetKb * KB;
        const fitted = await fitToSize(
          (scale, quality) =>
            encodeImage(source.bitmap, { width: base.width * scale, height: base.height * scale }, format, quality),
          bytes,
          { qualityAdjustable: format !== "png", maxQuality: format === "png" ? 1 : DEFAULT_QUALITY, signal: controller.signal },
        );
        blob = fitted.blob;
        size = { width: Math.max(1, Math.round(base.width * fitted.scale)), height: Math.max(1, Math.round(base.height * fitted.scale)) };
        target = { bytes, reached: fitted.reachedTarget };
      } else {
        blob = await encodeImage(source.bitmap, base, format, DEFAULT_QUALITY);
      }
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setResult({
        url,
        fileName: outputFileName(source.file.name, "-resized", formatInfo(format).extension),
        size: blob.size,
        width: size.width,
        height: size.height,
        target,
      });
    } catch (error) {
      if (!(error instanceof FitAbortedError)) {
        setFailed(error instanceof Error && error.message.startsWith("Your browser") ? error.message : "We couldn’t resize this image. Try another format or size.");
      }
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  }, [source, busy, dimensions, targetKb, format, releaseResult]);

  const cancel = useCallback(() => abortRef.current?.abort(), []);

  const pick = useCallback(
    async (file: File) => {
      releaseResult();
      setFailed(null);
      await image.pick(file);
    },
    [image, releaseResult],
  );

  const reset = useCallback(() => {
    abortRef.current?.abort();
    releaseResult();
    image.clear();
  }, [image, releaseResult]);

  return {
    source,
    rejected: image.rejected,
    readError: image.error,
    targetKb,
    dimensions,
    format,
    busy,
    result,
    failed,
    setTargetKb: (value: number | null) => {
      setTargetKb(value);
      releaseResult();
    },
    setDimensions: (value: Dimensions) => {
      setDimensions(value);
      releaseResult();
    },
    setFormat: (value: OutputFormat) => {
      setFormat(value);
      releaseResult();
    },
    pick,
    run,
    cancel,
    reset,
  };
}

export type ResizeController = ReturnType<typeof useResizeImage>;
