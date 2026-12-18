/**
 * Browser-side watermarking: draws semi-transparent text or an image on each
 * page in range. Existing page content is kept; the stamp is drawn on top.
 * This is a visible mark, not protection: anyone with a PDF editor can remove it.
 */

import { loadDocument, loadPdfLib, toPageSpace, yieldToBrowser } from "@/features/pdf-tools/shared/utils/pdf-document";
import type { LogoFormat } from "./image-signature";
import { COLORS, rotatedBounds, tilePositions, type WatermarkOptions } from "./watermark";

export class WatermarkError extends Error {
  constructor(readonly code: "encrypted" | "unreadable" | "aborted" | "bad-image") {
    super(code);
    this.name = "WatermarkError";
  }
}

export type WatermarkProgress = { pagesDone: number; pagesTotal: number };

export type WatermarkLogo = { bytes: ArrayBuffer; format: LogoFormat };

type Options = {
  logo?: WatermarkLogo;
  signal?: AbortSignal;
  onProgress?: (progress: WatermarkProgress) => void;
};

/** Space between tiles, as a fraction of the tile's shorter side. */
const TILE_GAP = 0.6;

/**
 * pdf-lib turns text and images around their bottom-left corner. This finds
 * that corner so the item, once turned, is centred on (cx, cy).
 */
export function originForCenter(cx: number, cy: number, width: number, height: number, degrees: number) {
  const rad = (degrees * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: cx - (width / 2) * cos + (height / 2) * sin,
    y: cy - (width / 2) * sin - (height / 2) * cos,
  };
}

export async function addWatermark(
  source: ArrayBuffer,
  options: WatermarkOptions,
  { logo, signal, onProgress }: Options = {},
): Promise<Uint8Array> {
  const { StandardFonts, degrees, rgb } = await loadPdfLib();
  const throwIfAborted = () => {
    if (signal?.aborted) throw new WatermarkError("aborted");
  };
  throwIfAborted();

  const loaded = await loadDocument(source);
  if (loaded.status !== "ready") throw new WatermarkError(loaded.status);
  const { doc } = loaded;

  // Embed once; every page then refers to the same font or image object.
  const font = options.kind === "text" ? await doc.embedFont(StandardFonts.HelveticaBold) : null;
  let image = null;
  if (options.kind === "logo") {
    if (!logo) throw new WatermarkError("bad-image");
    try {
      image = logo.format === "png" ? await doc.embedPng(logo.bytes) : await doc.embedJpg(logo.bytes);
    } catch {
      throw new WatermarkError("bad-image");
    }
  }

  const pages = doc.getPages();
  const opacity = options.opacity / 100;
  const [r, g, b] = COLORS[options.color].rgb;
  const first = Math.max(1, options.firstPage);
  const last = Math.min(pages.length, options.lastPage);
  const pagesTotal = Math.max(0, last - first + 1);
  let pagesDone = 0;

  for (let index = first - 1; index < last; index++) {
    throwIfAborted();
    const page = pages[index];
    if (!page) continue;

    const box = page.getCropBox();
    const pageRotation = ((page.getRotation().angle % 360) + 360) % 360;
    const sideways = pageRotation === 90 || pageRotation === 270;
    const visualWidth = sideways ? box.height : box.width;
    const visualHeight = sideways ? box.width : box.height;

    let itemWidth: number;
    let itemHeight: number;
    if (font) {
      itemWidth = font.widthOfTextAtSize(options.text, options.fontSize);
      itemHeight = font.heightAtSize(options.fontSize, { descender: false });
    } else if (image) {
      itemWidth = (visualWidth * options.logoScale) / 100;
      itemHeight = itemWidth * (image.height / image.width);
    } else {
      continue;
    }

    const bounds = rotatedBounds(itemWidth, itemHeight, options.rotation);
    const centers =
      options.layout === "tiled"
        ? tilePositions(visualWidth, visualHeight, bounds.width, bounds.height, Math.min(itemWidth, itemHeight) * TILE_GAP + 24)
        : [{ x: visualWidth / 2, y: visualHeight / 2 }];

    const rotate = degrees(options.rotation + pageRotation);
    for (const center of centers) {
      const origin = originForCenter(center.x, center.y, itemWidth, itemHeight, options.rotation);
      const { x, y } = toPageSpace(box, pageRotation, origin.x, origin.y);
      if (font) {
        page.drawText(options.text, { x, y, size: options.fontSize, font, color: rgb(r, g, b), opacity, rotate });
      } else if (image) {
        page.drawImage(image, { x, y, width: itemWidth, height: itemHeight, opacity, rotate });
      }
    }

    pagesDone += 1;
    onProgress?.({ pagesDone, pagesTotal });
    if (pagesDone % 20 === 0) await yieldToBrowser();
  }

  throwIfAborted();
  const output = await doc.save();
  throwIfAborted();
  return output;
}
