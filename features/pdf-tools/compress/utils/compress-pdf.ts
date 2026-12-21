/** Browser-side PDF compression. Nothing is uploaded. */

import { loadDocument, loadPdfLib, yieldToBrowser } from "@/features/pdf-tools/shared/utils/pdf-document";
import { openRasterDocument } from "@/features/pdf-tools/shared/utils/render-pdf-page";
import { COMPRESSION_LEVELS, TARGET_LADDER, type CompressionLevel, type RasterSpec } from "./compression-levels";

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

type LoadedPdf = Awaited<ReturnType<typeof openChecked>>;

async function openChecked(source: ArrayBuffer) {
  // Checked first for every mode, so PDF.js never asks for a password.
  const loaded = await loadDocument(source);
  if (loaded.status !== "ready") throw new CompressError(loaded.status);
  return loaded.doc;
}

function abortCheck(signal?: AbortSignal) {
  return () => {
    if (signal?.aborted) throw new CompressError("aborted");
  };
}

/** Lossless: object streams pack the cross-reference table and small objects tightly. */
async function saveLossless(doc: LoadedPdf): Promise<Uint8Array> {
  return doc.save({ useObjectStreams: true });
}

/** Redraws every page as a JPEG at the given resolution and quality. */
async function rasterize(
  source: ArrayBuffer,
  doc: LoadedPdf,
  spec: RasterSpec,
  { signal, onProgress }: CompressOptions,
): Promise<Uint8Array> {
  const throwIfAborted = abortCheck(signal);
  const pagesTotal = doc.getPageCount();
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

export async function compressPdf(
  source: ArrayBuffer,
  level: CompressionLevel,
  options: CompressOptions = {},
): Promise<Uint8Array> {
  const throwIfAborted = abortCheck(options.signal);
  const doc = await openChecked(source);
  throwIfAborted();

  const spec = COMPRESSION_LEVELS[level];
  if (spec.keepsText || !spec.dpi || !spec.jpegQuality) {
    const output = await saveLossless(doc);
    throwIfAborted();
    const pagesTotal = doc.getPageCount();
    options.onProgress?.({ pagesDone: pagesTotal, pagesTotal });
    return output;
  }
  return rasterize(source, doc, { dpi: spec.dpi, jpegQuality: spec.jpegQuality }, options);
}

export type TargetResult = {
  output: Uint8Array;
  /** False when even the strongest setting stayed above the target; output is then the smallest attempt. */
  reachedTarget: boolean;
  /** Whether text stayed selectable (only the lossless pass keeps it). */
  keptText: boolean;
};

/**
 * Tries the gentlest settings first and stops at the first output that fits,
 * so the file keeps as much quality as the target allows.
 */
export async function compressPdfToTarget(
  source: ArrayBuffer,
  targetBytes: number,
  options: CompressOptions = {},
): Promise<TargetResult> {
  const throwIfAborted = abortCheck(options.signal);
  const doc = await openChecked(source);
  throwIfAborted();

  const lossless = await saveLossless(doc);
  throwIfAborted();
  if (lossless.byteLength <= targetBytes) {
    const pagesTotal = doc.getPageCount();
    options.onProgress?.({ pagesDone: pagesTotal, pagesTotal });
    return { output: lossless, reachedTarget: true, keptText: true };
  }

  let smallest: TargetResult = { output: lossless, reachedTarget: false, keptText: true };
  for (const spec of TARGET_LADDER) {
    const output = await rasterize(source, doc, spec, options);
    if (output.byteLength <= targetBytes) return { output, reachedTarget: true, keptText: false };
    if (output.byteLength < smallest.output.byteLength) smallest = { output, reachedTarget: false, keptText: false };
  }
  return smallest;
}
