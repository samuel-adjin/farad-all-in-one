import { fitToSize } from "@/features/image-tools/shared/utils/fit-to-size";
import type { PhotoImage } from "./background";
import { cropRect, PRINT_SHEET_PX, printPixels, sheetLayout, specPixels, type Crop, type PhotoSpec } from "./photo-specs";

function canvasOf(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available.");
  return { canvas, ctx };
}

const toJpeg = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Encoding failed"))), "image/jpeg", quality),
  );

/** Draws the cropped photo at the spec's exact pixel size. */
export function drawPhoto(image: PhotoImage, spec: PhotoSpec, crop: Crop): HTMLCanvasElement {
  const size = specPixels(spec);
  const rect = cropRect(image, size.width / size.height, crop);
  const { canvas, ctx } = canvasOf(size.width, size.height);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size.width, size.height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, rect.x, rect.y, rect.width, rect.height, 0, 0, size.width, size.height);
  return canvas;
}

/**
 * Encodes the photo, keeping its exact pixel size. With a KB limit only the
 * JPEG quality is lowered, because portals check dimensions too.
 */
export async function encodePhoto(photo: HTMLCanvasElement, maxKb?: number) {
  if (!maxKb) return { blob: await toJpeg(photo, 0.95), reachedTarget: true };
  const fitted = await fitToSize((_scale, quality) => toJpeg(photo, quality), maxKb * 1024, {
    minQuality: 0.2,
    maxQuality: 0.95,
    minScale: 1,
  });
  return { blob: fitted.blob, reachedTarget: fitted.reachedTarget };
}

/** Tiles the photo at true size on 4 × 6 in paper (300 dpi) with light cut lines. */
export async function renderPrintSheet(photo: HTMLCanvasElement, spec: PhotoSpec) {
  const tile = printPixels(spec);
  const layout = sheetLayout(tile, PRINT_SHEET_PX, 0);
  const { canvas, ctx } = canvasOf(PRINT_SHEET_PX.width, PRINT_SHEET_PX.height);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = "high";
  const left = Math.floor((canvas.width - layout.columns * tile.width) / 2);
  const top = Math.floor((canvas.height - layout.rows * tile.height) / 2);
  ctx.strokeStyle = "#c8c8c8";
  ctx.lineWidth = 1;
  for (let row = 0; row < layout.rows; row++) {
    for (let column = 0; column < layout.columns; column++) {
      const x = left + column * tile.width;
      const y = top + row * tile.height;
      ctx.drawImage(photo, x, y, tile.width, tile.height);
      ctx.strokeRect(x + 0.5, y + 0.5, tile.width - 1, tile.height - 1);
    }
  }
  return { blob: await toJpeg(canvas, 0.95), count: layout.count, width: canvas.width, height: canvas.height };
}
