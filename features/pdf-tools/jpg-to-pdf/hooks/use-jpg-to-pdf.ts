"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { checkImageFile, type ImageFormat } from "@/features/pdf-tools/edit/utils/validate-image";
import { readJpegRotation, type Rotation } from "../utils/exif-orientation";
import { moveItem } from "../utils/image-order";
import { ImagesToPdfError, imagesToPdf, outputFileName, type ImagesToPdfProgress } from "../utils/images-to-pdf";
import { MAX_IMAGES, MAX_IMAGE_BYTES } from "../utils/limits";
import type { Margin, PageSize } from "../utils/page-layout";

export type ImageItem = {
  id: string;
  file: File;
  /** Object URL for the on-screen preview; revoked when the image leaves the list. */
  previewUrl: string;
  format: ImageFormat;
  rotation: Rotation;
};

export type ImageRejectReason = "too-large" | "not-image" | "unreadable" | "too-many";
export type RejectedImage = { name: string; size: number; reason: ImageRejectReason };
export type JpgToPdfResult = { url: string; fileName: string; pageCount: number; size: number };

type Phase = "editing" | "processing" | "success";

let idCounter = 0;

export function useJpgToPdf() {
  const [items, setItems] = useState<ImageItem[]>([]);
  const [rejected, setRejected] = useState<RejectedImage[]>([]);
  const [pageSize, setPageSize] = useState<PageSize>("fit");
  const [margin, setMargin] = useState<Margin>("none");
  const [phase, setPhase] = useState<Phase>("editing");
  const [progress, setProgress] = useState<ImagesToPdfProgress | null>(null);
  const [result, setResult] = useState<JpgToPdfResult | null>(null);
  const [failedName, setFailedName] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const resultUrlRef = useRef<string | null>(null);
  // Mirrors `items` so cleanup on unmount can revoke every preview URL.
  const itemsRef = useRef<ImageItem[]>([]);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const releaseResult = useCallback(() => {
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    resultUrlRef.current = null;
    setResult(null);
  }, []);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      for (const item of itemsRef.current) URL.revokeObjectURL(item.previewUrl);
    },
    [],
  );

  const addFiles = useCallback(async (incoming: Iterable<File>) => {
    const files = Array.from(incoming);
    if (!files.length) return;
    setSaveFailed(false);
    setFailedName(null);
    const added: ImageItem[] = [];
    const refused: RejectedImage[] = [];
    let room = MAX_IMAGES - itemsRef.current.length;

    for (const file of files) {
      if (room <= 0) {
        refused.push({ name: file.name, size: file.size, reason: "too-many" });
        continue;
      }
      const check = await checkImageFile(file, MAX_IMAGE_BYTES);
      if (!check.ok) {
        refused.push({ name: file.name, size: file.size, reason: check.reason });
        continue;
      }
      const rotation =
        check.info.format === "jpg" ? readJpegRotation(new Uint8Array(await file.slice(0, 128 * 1024).arrayBuffer())) : 0;
      added.push({
        id: `i${++idCounter}`,
        file,
        previewUrl: URL.createObjectURL(file),
        format: check.info.format,
        rotation,
      });
      room -= 1;
    }

    setItems((current) => [...current, ...added]);
    setRejected(refused);
    const parts = [];
    if (added.length) parts.push(`${added.length} ${added.length === 1 ? "image" : "images"} added.`);
    if (refused.length) parts.push(`${refused.length} not added.`);
    setAnnouncement(parts.join(" "));
  }, []);

  const removeImage = useCallback(
    (id: string) => {
      const item = items.find((entry) => entry.id === id);
      if (!item) return;
      URL.revokeObjectURL(item.previewUrl);
      setItems(items.filter((entry) => entry.id !== id));
      setFailedName(null);
      setAnnouncement(`${item.file.name} removed.`);
    },
    [items],
  );

  const moveImage = useCallback(
    (index: number, delta: number) => {
      const to = index + delta;
      if (to < 0 || to >= items.length) return;
      setItems(moveItem(items, index, to));
      setAnnouncement(`Moved to position ${to + 1} of ${items.length}.`);
    },
    [items],
  );

  const canSave = phase === "editing" && items.length > 0;

  const save = useCallback(async () => {
    if (!canSave) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("processing");
    setSaveFailed(false);
    setFailedName(null);
    setProgress({ imagesDone: 0, imagesTotal: items.length });

    try {
      const sources = await Promise.all(
        items.map(async (item) => ({ bytes: await item.file.arrayBuffer(), format: item.format, rotation: item.rotation })),
      );
      const bytes = await imagesToPdf(sources, { pageSize, margin, signal: controller.signal, onProgress: setProgress });
      releaseResult();
      const blob = new Blob([bytes.slice().buffer], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      resultUrlRef.current = url;
      setResult({ url, fileName: outputFileName(items[0]?.file.name), pageCount: items.length, size: blob.size });
      setPhase("success");
      setAnnouncement("Your PDF is ready.");
    } catch (error) {
      setPhase("editing");
      if (error instanceof ImagesToPdfError && error.code === "aborted") {
        setAnnouncement("Conversion cancelled.");
      } else {
        const index = error instanceof ImagesToPdfError ? error.imageIndex : undefined;
        setFailedName(index === undefined ? null : (items[index]?.file.name ?? null));
        setSaveFailed(true);
        setAnnouncement("We couldn’t make the PDF.");
      }
    } finally {
      abortRef.current = null;
      setProgress(null);
    }
  }, [canSave, items, pageSize, margin, releaseResult]);

  const cancel = useCallback(() => abortRef.current?.abort(), []);

  const backToEditing = useCallback(() => {
    releaseResult();
    setPhase("editing");
  }, [releaseResult]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    releaseResult();
    for (const item of itemsRef.current) URL.revokeObjectURL(item.previewUrl);
    setItems([]);
    setRejected([]);
    setSaveFailed(false);
    setFailedName(null);
    setPhase("editing");
    setAnnouncement("Cleared. Choose images to convert.");
  }, [releaseResult]);

  return {
    items,
    rejected,
    pageSize,
    margin,
    phase,
    progress,
    result,
    saveFailed,
    failedName,
    canSave,
    announcement,
    maxImages: MAX_IMAGES,
    maxImageBytes: MAX_IMAGE_BYTES,
    addFiles,
    removeImage,
    moveImage,
    setPageSize,
    setMargin,
    save,
    cancel,
    backToEditing,
    reset,
  };
}

export type JpgToPdfController = ReturnType<typeof useJpgToPdf>;
