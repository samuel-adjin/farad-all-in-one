/**
 * Browser-side rotation. Only each page's /Rotate entry changes; page content
 * is not re-encoded, so quality is untouched.
 */

import { loadDocument, loadPdfLib, yieldToBrowser } from "@/features/pdf-tools/shared/utils/pdf-document";
import { normalizeAngle, type Rotations } from "./rotation";

export class RotateError extends Error {
  constructor(readonly code: "encrypted" | "unreadable" | "aborted") {
    super(code);
    this.name = "RotateError";
  }
}

export type RotateProgress = { pagesDone: number; pagesTotal: number };

type RotateOptions = {
  signal?: AbortSignal;
  onProgress?: (progress: RotateProgress) => void;
};

export async function rotatePdf(
  source: ArrayBuffer,
  rotations: Rotations,
  { signal, onProgress }: RotateOptions = {},
): Promise<Uint8Array> {
  const { degrees } = await loadPdfLib();
  const throwIfAborted = () => {
    if (signal?.aborted) throw new RotateError("aborted");
  };
  throwIfAborted();

  const loaded = await loadDocument(source);
  if (loaded.status !== "ready") throw new RotateError(loaded.status);
  const pages = loaded.doc.getPages();

  const pagesTotal = rotations.size;
  let pagesDone = 0;
  for (const [index, delta] of rotations) {
    throwIfAborted();
    const page = pages[index];
    if (!page) throw new RotateError("unreadable");
    page.setRotation(degrees(normalizeAngle(page.getRotation().angle + delta)));
    pagesDone += 1;
    onProgress?.({ pagesDone, pagesTotal });
    await yieldToBrowser();
  }

  throwIfAborted();
  const output = await loaded.doc.save();
  throwIfAborted();
  return output;
}
