/**
 * Renders every page of a PDF to a JPEG in the browser with PDF.js. Nothing
 * is uploaded; the images exist only as blobs on this device.
 */

import { openRasterDocument, type RasterDocument } from "@/features/pdf-tools/shared/utils/render-pdf-page";
import { yieldToBrowser } from "@/features/pdf-tools/shared/utils/pdf-document";
import { renderScale } from "./jpg-options";

export class PdfToJpgError extends Error {
  constructor(readonly code: "unreadable" | "aborted") {
    super(code);
    this.name = "PdfToJpgError";
  }
}

export type PdfToJpgProgress = { pagesDone: number; pagesTotal: number };

export type JpgPage = { blob: Blob; pageIndex: number };

type PdfToJpgOptions = {
  dpi: number;
  quality: number;
  signal?: AbortSignal;
  onProgress?: (progress: PdfToJpgProgress) => void;
};

export async function convertPdfToJpg(
  file: Blob,
  { dpi, quality, signal, onProgress }: PdfToJpgOptions,
): Promise<JpgPage[]> {
  const throwIfAborted = () => {
    if (signal?.aborted) throw new PdfToJpgError("aborted");
  };
  throwIfAborted();

  let doc: RasterDocument;
  try {
    doc = await openRasterDocument(file);
  } catch {
    throw new PdfToJpgError("unreadable");
  }

  try {
    const pagesTotal = doc.pageCount;
    const pages: JpgPage[] = [];
    onProgress?.({ pagesDone: 0, pagesTotal });
    for (let pageIndex = 0; pageIndex < pagesTotal; pageIndex++) {
      throwIfAborted();
      let jpeg: Blob;
      try {
        const size = await doc.getPageSize(pageIndex);
        ({ jpeg } = await doc.renderPageJpeg(pageIndex, renderScale(dpi, size.width, size.height), quality, signal));
      } catch {
        throwIfAborted();
        throw new PdfToJpgError("unreadable");
      }
      pages.push({ blob: jpeg, pageIndex });
      onProgress?.({ pagesDone: pageIndex + 1, pagesTotal });
      await yieldToBrowser();
    }
    throwIfAborted();
    return pages;
  } finally {
    doc.destroy();
  }
}
