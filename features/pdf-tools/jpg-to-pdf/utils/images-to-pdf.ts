/**
 * Builds a PDF from JPEG and PNG images in the browser with pdf-lib. JPEGs
 * are embedded as-is (no re-encoding), so photo quality is kept.
 */

import { loadPdfLib, yieldToBrowser } from "@/features/pdf-tools/shared/utils/pdf-document";
import type { ImageFormat } from "@/features/pdf-tools/edit/utils/validate-image";
import type { Rotation } from "./exif-orientation";
import { layoutPage, type LayoutOptions } from "./page-layout";

export class ImagesToPdfError extends Error {
  constructor(
    readonly code: "unreadable" | "aborted",
    /** Zero-based index of the image that failed, when known. */
    readonly imageIndex?: number,
  ) {
    super(code);
    this.name = "ImagesToPdfError";
  }
}

export type SourceImage = { bytes: ArrayBuffer; format: ImageFormat; rotation: Rotation };
export type ImagesToPdfProgress = { imagesDone: number; imagesTotal: number };

type ImagesToPdfOptions = LayoutOptions & {
  signal?: AbortSignal;
  onProgress?: (progress: ImagesToPdfProgress) => void;
};

export async function imagesToPdf(
  images: readonly SourceImage[],
  { signal, onProgress, ...layout }: ImagesToPdfOptions,
): Promise<Uint8Array> {
  const throwIfAborted = () => {
    if (signal?.aborted) throw new ImagesToPdfError("aborted");
  };
  throwIfAborted();
  const { PDFDocument, degrees } = await loadPdfLib();
  const doc = await PDFDocument.create();

  const imagesTotal = images.length;
  for (const [index, image] of images.entries()) {
    throwIfAborted();
    let embedded;
    try {
      embedded = image.format === "jpg" ? await doc.embedJpg(image.bytes) : await doc.embedPng(image.bytes);
    } catch {
      throw new ImagesToPdfError("unreadable", index);
    }
    const quarterTurn = image.rotation === 90 || image.rotation === 270;
    const shownWidth = quarterTurn ? embedded.height : embedded.width;
    const shownHeight = quarterTurn ? embedded.width : embedded.height;
    const { pageWidth, pageHeight, box } = layoutPage(shownWidth, shownHeight, layout);
    const page = doc.addPage([pageWidth, pageHeight]);

    // pdf-lib rotates counter-clockwise around (x, y), so the anchor moves to keep the image inside `box`.
    const drawWidth = quarterTurn ? box.height : box.width;
    const drawHeight = quarterTurn ? box.width : box.height;
    const anchor =
      image.rotation === 90
        ? { x: box.x, y: box.y + box.height }
        : image.rotation === 180
          ? { x: box.x + box.width, y: box.y + box.height }
          : image.rotation === 270
            ? { x: box.x + box.width, y: box.y }
            : { x: box.x, y: box.y };
    page.drawImage(embedded, { ...anchor, width: drawWidth, height: drawHeight, rotate: degrees(-image.rotation) });

    onProgress?.({ imagesDone: index + 1, imagesTotal });
    await yieldToBrowser();
  }

  throwIfAborted();
  const output = await doc.save();
  throwIfAborted();
  return output;
}

/** "holiday.jpg" → "holiday.pdf"; several images keep the first name. */
export function outputFileName(firstImageName: string | undefined): string {
  const base = (firstImageName ?? "").replace(/\.(jpe?g|png)$/i, "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "").trim();
  return `${base || "images"}.pdf`;
}
