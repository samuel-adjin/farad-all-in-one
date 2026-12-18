export type SizeComparison = {
  /** The output was not smaller, so the original file is offered instead. */
  keptOriginal: boolean;
  finalSize: number;
  savedBytes: number;
  /** Whole percent saved, 0 when the original is kept. */
  savedPercent: number;
};

export function compareSizes(originalSize: number, compressedSize: number): SizeComparison {
  if (originalSize <= 0 || compressedSize >= originalSize) {
    return { keptOriginal: true, finalSize: originalSize, savedBytes: 0, savedPercent: 0 };
  }
  const savedBytes = originalSize - compressedSize;
  return {
    keptOriginal: false,
    finalSize: compressedSize,
    savedBytes,
    // Floor so a tiny saving never rounds up to a claim we did not make.
    savedPercent: Math.floor((savedBytes / originalSize) * 100),
  };
}

export function compressedFileName(original: string): string {
  const base = original.replace(/\.pdf$/i, "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "").trim() || "document";
  return `${base}-compressed.pdf`;
}
