/** Browser-side PDF compression. Nothing is uploaded. */

import { loadDocument, loadPdfLib, yieldToBrowser } from "@/features/pdf-tools/shared/utils/pdf-document";
import { openRasterDocument } from "@/features/pdf-tools/shared/utils/render-pdf-page";
import { COMPRESSION_LEVELS, type CompressionLevel } from "./compression-levels";

export class CompressError extends Error {
  constructor(readonly code: "encrypted" | "unreadable" | "aborted") {
    super(code);
    this.name = "CompressError";
  }
}

export type CompressProgress = { pagesDone: number; pagesTotal: number };

type CompressOptions = {
  signal?: AbortSignal;
  onProgress?: (progress: CompressProgress) => void;
};

export async function compressPdf(
  source: ArrayBuffer,
  level: CompressionLevel,
  { signal, onProgress }: CompressOptions = {},
): Promise<Uint8Array> {
  const throwIfAborted = () => {
    if (signal?.aborted) throw new CompressError("aborted");
  };

  // Checked first for every level, so PDF.js never asks for a password.
  const loaded = await loadDocument(source);
  if (loaded.status !== "ready") throw new CompressError(loaded.status);
  const doc = loaded.doc;
  const pagesTotal = doc.getPageCount();
  throwIfAborted();

  const spec = COMPRESSION_LEVELS[level];
  if (spec.keepsText || !spec.dpi || !spec.jpegQuality) {
    // Lossless: object streams pack the cross-reference table and small objects tightly.
    const output = await doc.save({ useObjectStreams: true });
    throwIfAborted();
    onProgress?.({ pagesDone: pagesTotal, pagesTotal });
    return output;
  }

  const { PDFDocument } = await loadPdfLib();
  const output = await PDFDocument.create();
  const title = doc.getTitle();
  if (title) output.setTitle(title);

  let raster;
  try {
    raster = await openRasterDocument(new Blob([source]));
  } catch {
    throw new CompressError("unreadable");
  }
  try {
    for (let index = 0; index < pagesTotal; index++) {
      throwIfAborted();
      let rendered;
      try {
        rendered = await raster.renderPageJpeg(index, spec.dpi / 72, spec.jpegQuality, signal);
      } catch (error) {
        throwIfAborted();
        throw error instanceof CompressError ? error : new CompressError("unreadable");
      }
      const image = await output.embedJpg(new Uint8Array(await rendered.jpeg.arrayBuffer()));
      const page = output.addPage([rendered.width, rendered.height]);
      page.drawImage(image, { x: 0, y: 0, width: rendered.width, height: rendered.height });
      onProgress?.({ pagesDone: index + 1, pagesTotal });
      await yieldToBrowser();
    }
  } finally {
    raster.destroy();
  }

  throwIfAborted();
  return output.save({ useObjectStreams: true });
}
