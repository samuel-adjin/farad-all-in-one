"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { checkImageFile, decodeImage, type ImageRejectReason } from "../utils/image-file";

export type ImageSource = {
  file: File;
  bitmap: ImageBitmap;
  width: number;
  height: number;
  /** Object URL for previews; revoked when replaced or unmounted. */
  previewUrl: string;
};

/** Validates, decodes and owns one picked image, releasing its memory when replaced. */
export function useImageSource() {
  const [source, setSource] = useState<ImageSource | null>(null);
  const [rejected, setRejected] = useState<{ name: string; reason: ImageRejectReason } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const currentRef = useRef<ImageSource | null>(null);

  const release = (item: ImageSource | null) => {
    if (!item) return;
    item.bitmap.close();
    URL.revokeObjectURL(item.previewUrl);
  };

  useEffect(() => () => release(currentRef.current), []);

  const pick = useCallback(async (file: File): Promise<ImageSource | null> => {
    setError(null);
    const check = await checkImageFile(file);
    if (!check.ok) {
      setRejected({ name: file.name, reason: check.reason });
      return null;
    }
    let bitmap: ImageBitmap;
    try {
      bitmap = await decodeImage(file);
    } catch {
      setRejected(null);
      setError(`We couldn’t read ${file.name}. It may be damaged; try another copy.`);
      return null;
    }
    setRejected(null);
    const next = { file, bitmap, width: bitmap.width, height: bitmap.height, previewUrl: URL.createObjectURL(file) };
    release(currentRef.current);
    currentRef.current = next;
    setSource(next);
    return next;
  }, []);

  const clear = useCallback(() => {
    release(currentRef.current);
    currentRef.current = null;
    setSource(null);
    setRejected(null);
    setError(null);
  }, []);

  return { source, rejected, error, pick, clear };
}
