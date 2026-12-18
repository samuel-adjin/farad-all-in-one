/**
 * Browser-side page numbering: draws a text label on each page in range.
 * Existing page content is kept; only a small text drawing is appended.
 */

import { loadDocument, loadPdfLib, toPageSpace, yieldToBrowser } from "@/features/pdf-tools/shared/utils/pdf-document";
import { formatLabel, splitPosition, type NumberingOptions } from "./numbering";

export class PageNumbersError extends Error {
  constructor(readonly code: "encrypted" | "unreadable" | "aborted") {
    super(code);
    this.name = "PageNumbersError";
  }
}

export { toPageSpace } from "@/features/pdf-tools/shared/utils/pdf-document";

export type PageNumbersProgress = { pagesDone: number; pagesTotal: number };

type Options = {
  signal?: AbortSignal;
  onProgress?: (progress: PageNumbersProgress) => void;
};

/** Distance from the page edge, in points (half an inch). */
export const MARGIN = 36;

export async function addPageNumbers(
  source: ArrayBuffer,
  options: NumberingOptions,
  { signal, onProgress }: Options = {},
): Promise<Uint8Array> {
  const { StandardFonts, degrees, rgb } = await loadPdfLib();
  const throwIfAborted = () => {
    if (signal?.aborted) throw new PageNumbersError("aborted");
  };
  throwIfAborted();

  const loaded = await loadDocument(source);
  if (loaded.status !== "ready") throw new PageNumbersError(loaded.status);
  const { doc } = loaded;
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const [edge, align] = splitPosition(options.position);
  const size = options.fontSize;
  const ascent = font.heightAtSize(size, { descender: false });

  const first = Math.max(1, options.firstPage);
  const last = Math.min(pages.length, options.lastPage);
  const pagesTotal = Math.max(0, last - first + 1);
  let pagesDone = 0;

  for (let index = first - 1; index < last; index++) {
    throwIfAborted();
    const page = pages[index];
    const label = formatLabel(options, index);
    if (!page || label === null) continue;

    const box = page.getCropBox();
    const rotation = ((page.getRotation().angle % 360) + 360) % 360;
    const sideways = rotation === 90 || rotation === 270;
    const visualWidth = sideways ? box.height : box.width;
    const visualHeight = sideways ? box.width : box.height;
    const textWidth = font.widthOfTextAtSize(label, size);

    const vx =
      align === "left" ? MARGIN : align === "right" ? visualWidth - MARGIN - textWidth : (visualWidth - textWidth) / 2;
    const vy = edge === "top" ? visualHeight - MARGIN - ascent : MARGIN;
    const { x, y } = toPageSpace(box, rotation, vx, vy);

    page.drawText(label, { x, y, size, font, color: rgb(0, 0, 0), rotate: degrees(rotation) });
    pagesDone += 1;
    onProgress?.({ pagesDone, pagesTotal });
    if (pagesDone % 20 === 0) await yieldToBrowser();
  }

  throwIfAborted();
  const output = await doc.save();
  throwIfAborted();
  return output;
}
