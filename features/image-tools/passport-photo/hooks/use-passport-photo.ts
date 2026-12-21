"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useImageSource } from "@/features/image-tools/shared/hooks/use-image-source";
import { outputFileName } from "@/features/image-tools/shared/utils/image-file";
import { detectFace, loadVision, segmentPerson } from "../services/vision";
import { autoCrop, checkHeadSize, type FaceBox } from "../utils/auto-fit";
import { KEEP_BACKGROUND, replaceBackground, type PhotoImage } from "../utils/background";
import {
  CUSTOM_SPEC_ID,
  DEFAULT_CROP,
  DEFAULT_CUSTOM_SIZE,
  getPhotoSpec,
  parseCustomSpec,
  specPixels,
  type Crop,
  type CustomSizeInput,
  type PhotoSpec,
} from "../utils/photo-specs";
import { drawPhoto, encodePhoto, renderPrintSheet } from "../utils/render-photo";

export type PassportResult = {
  photo: { url: string; fileName: string; size: number; width: number; height: number; reachedTarget: boolean };
  sheet: { url: string; fileName: string; size: number; width: number; height: number; count: number };
};

/** What on-device analysis found: drives auto-fit and background removal. */
export type Analysis =
  | { status: "idle" }
  | { status: "working" }
  | { status: "ready"; face: FaceBox | null; mask: HTMLCanvasElement | null }
  | { status: "unavailable" };

const FALLBACK_CUSTOM = parseCustomSpec(DEFAULT_CUSTOM_SIZE);

export function usePassportPhoto(initialSpecId = "us") {
  const image = useImageSource();
  const [specId, setSpecIdState] = useState(initialSpecId);
  const [customSize, setCustomSizeState] = useState<CustomSizeInput>(DEFAULT_CUSTOM_SIZE);
  const [crop, setCropState] = useState<Crop>(DEFAULT_CROP);
  const [maxKb, setMaxKbState] = useState<number | null>(getPhotoSpec(initialSpecId).maxKb ?? null);
  const [background, setBackgroundState] = useState<string>("#ffffff");
  const [edgeStrength, setEdgeStrengthState] = useState(0.5);
  const [analysis, setAnalysis] = useState<Analysis>({ status: "idle" });
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [result, setResult] = useState<PassportResult | null>(null);
  const urlsRef = useRef<string[]>([]);
  const pickRef = useRef(0);

  const releaseResult = useCallback(() => {
    urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    urlsRef.current = [];
    setResult(null);
  }, []);

  useEffect(() => () => urlsRef.current.forEach((url) => URL.revokeObjectURL(url)), []);

  const custom = specId === CUSTOM_SPEC_ID ? parseCustomSpec(customSize) : null;
  const customError = custom && !custom.ok ? custom : null;
  const spec: PhotoSpec = custom
    ? custom.ok
      ? custom.spec
      : FALLBACK_CUSTOM.ok
        ? FALLBACK_CUSTOM.spec
        : getPhotoSpec("id-35x45")
    : getPhotoSpec(specId);

  const source = image.source;
  const face = analysis.status === "ready" ? analysis.face : null;
  const mask = analysis.status === "ready" ? analysis.mask : null;

  // The photo with its background swapped; recomputed only when inputs change.
  const photo: PhotoImage | null = useMemo(() => {
    if (!source) return null;
    if (!mask || background === KEEP_BACKGROUND) return source.bitmap;
    try {
      return replaceBackground(source.bitmap, mask, background, edgeStrength);
    } catch {
      return source.bitmap;
    }
  }, [source, mask, background, edgeStrength]);

  const headCheck = source && face ? checkHeadSize(source.bitmap, face, spec, crop) : null;

  const fitToFace = useCallback(
    (nextSpec: PhotoSpec, target = face) => {
      if (source && target) setCropState(autoCrop(source.bitmap, target, nextSpec));
    },
    [source, face],
  );

  const analyse = useCallback(async (bitmap: ImageBitmap, nextSpec: PhotoSpec) => {
    const token = ++pickRef.current;
    setAnalysis({ status: "working" });
    try {
      const vision = await loadVision();
      if (token !== pickRef.current) return;
      const found = detectFace(vision, bitmap);
      const personMask = segmentPerson(vision, bitmap);
      if (token !== pickRef.current) return;
      setAnalysis({ status: "ready", face: found, mask: personMask });
      if (found) setCropState(autoCrop(bitmap, found, nextSpec));
    } catch {
      if (token === pickRef.current) setAnalysis({ status: "unavailable" });
    }
  }, []);

  const make = useCallback(async () => {
    if (!source || !photo || busy || customError) return;
    setBusy(true);
    setFailed(false);
    releaseResult();
    try {
      const canvas = drawPhoto(photo, spec, crop);
      const [encoded, sheet] = await Promise.all([encodePhoto(canvas, maxKb ?? undefined), renderPrintSheet(canvas, spec)]);
      const photoUrl = URL.createObjectURL(encoded.blob);
      const sheetUrl = URL.createObjectURL(sheet.blob);
      urlsRef.current = [photoUrl, sheetUrl];
      setResult({
        photo: {
          url: photoUrl,
          fileName: outputFileName(source.file.name, `-${spec.id}-photo`, "jpg"),
          size: encoded.blob.size,
          ...specPixels(spec),
          reachedTarget: encoded.reachedTarget,
        },
        sheet: {
          url: sheetUrl,
          fileName: outputFileName(source.file.name, `-${spec.id}-print-4x6`, "jpg"),
          size: sheet.blob.size,
          width: sheet.width,
          height: sheet.height,
          count: sheet.count,
        },
      });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }, [source, photo, busy, customError, spec, crop, maxKb, releaseResult]);

  const pick = useCallback(
    async (file: File) => {
      releaseResult();
      const picked = await image.pick(file);
      if (!picked) return;
      setCropState(DEFAULT_CROP);
      void analyse(picked.bitmap, spec);
    },
    [image, releaseResult, analyse, spec],
  );

  const reset = useCallback(() => {
    pickRef.current++;
    releaseResult();
    image.clear();
    setAnalysis({ status: "idle" });
    setCropState(DEFAULT_CROP);
  }, [image, releaseResult]);

  return {
    source,
    photo,
    rejected: image.rejected,
    readError: image.error,
    spec,
    specId,
    customSize,
    customError,
    crop,
    maxKb,
    background,
    edgeStrength,
    analysis,
    face,
    headCheck,
    busy,
    failed,
    result,
    setSpecId: (id: string) => {
      setSpecIdState(id);
      releaseResult();
      if (id === CUSTOM_SPEC_ID) {
        const parsed = parseCustomSpec(customSize);
        if (parsed.ok) fitToFace(parsed.spec);
        return;
      }
      const next = getPhotoSpec(id);
      setMaxKbState(next.maxKb ?? null);
      fitToFace(next);
    },
    setCustomSize: (next: CustomSizeInput) => {
      setCustomSizeState(next);
      releaseResult();
      const parsed = parseCustomSpec(next);
      if (parsed.ok) fitToFace(parsed.spec);
    },
    setCrop: (next: Crop) => {
      setCropState(next);
      releaseResult();
    },
    refit: () => {
      releaseResult();
      fitToFace(spec);
    },
    setMaxKb: (value: number | null) => {
      setMaxKbState(value);
      releaseResult();
    },
    setEdgeStrength: (value: number) => {
      setEdgeStrengthState(value);
      releaseResult();
    },
    setBackground: (value: string) => {
      setBackgroundState(value);
      releaseResult();
    },
    pick,
    make,
    reset,
  };
}

export type PassportController = ReturnType<typeof usePassportPhoto>;
