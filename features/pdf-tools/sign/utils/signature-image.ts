/**
 * Turns a drawn or typed signature into a tightly cropped transparent PNG,
 * entirely in the browser.
 */

import type { Point, Rect } from "@/features/pdf-tools/shared/utils/coords";

export type RenderedSignature = { blob: Blob; width: number; height: number };

/** Ink colours offered for drawn and typed signatures. */
export const INK_COLORS = [
  { value: "#111827", label: "Black" },
  { value: "#1d3f9e", label: "Blue" },
] as const;

/**
 * Script-style fonts that ship with common systems. The stack ends with the
 * generic `cursive`, so every device draws something handwriting-like.
 */
export const SIGNATURE_FONTS = [
  { value: '"Segoe Script", "Snell Roundhand", "Apple Chancery", cursive', label: "Flowing" },
  { value: '"Brush Script MT", "Bradley Hand", "Comic Sans MS", cursive', label: "Brush" },
  { value: '"Lucida Handwriting", "Noteworthy", "Segoe Print", cursive', label: "Upright" },
] as const;

/** Size of the drawing pad in its own units; strokes are stored in these. */
export const PAD = { width: 600, height: 200 } as const;
/** Pen width on the pad, in pad units. */
export const PEN_WIDTH = 4;

/** Output pixels per pad unit, so the PNG stays sharp when printed. */
const SCALE = 2;
/** Transparent margin kept around the ink, in output pixels. */
const MARGIN = 6;
/** Alpha below this counts as empty, so antialiasing fuzz doesn't stretch the crop. */
const ALPHA_THRESHOLD = 8;

/** Bounds of the pixels with visible ink in RGBA data, or null if there is none. */
export function inkBounds(data: Uint8ClampedArray, width: number, height: number): Rect | null {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if ((data[(y * width + x) * 4 + 3] ?? 0) < ALPHA_THRESHOLD) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (maxX < 0) return null;
  return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

/** Grows `rect` by `margin` on each side without leaving the canvas. */
export function padBounds(rect: Rect, margin: number, width: number, height: number): Rect {
  const x = Math.max(rect.x - margin, 0);
  const y = Math.max(rect.y - margin, 0);
  return { x, y, width: Math.min(rect.x + rect.width + margin, width) - x, height: Math.min(rect.y + rect.height + margin, height) - y };
}

function context(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available.");
  return ctx;
}

/** Crops the canvas to its ink and encodes it as PNG; null when nothing was drawn. */
async function cropToPng(canvas: HTMLCanvasElement): Promise<RenderedSignature | null> {
  const ctx = context(canvas);
  const { width, height } = canvas;
  const found = inkBounds(ctx.getImageData(0, 0, width, height).data, width, height);
  if (!found) return null;
  const box = padBounds(found, MARGIN, width, height);
  const out = document.createElement("canvas");
  out.width = box.width;
  out.height = box.height;
  context(out).drawImage(canvas, box.x, box.y, box.width, box.height, 0, 0, box.width, box.height);
  const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("The signature couldn’t be encoded.");
  return { blob, width: box.width, height: box.height };
}

export async function renderDrawnSignature(strokes: readonly (readonly Point[])[], color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = PAD.width * SCALE;
  canvas.height = PAD.height * SCALE;
  const ctx = context(canvas);
  ctx.scale(SCALE, SCALE);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = PEN_WIDTH;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const stroke of strokes) {
    const [first, ...rest] = stroke;
    if (!first) continue;
    if (rest.length === 0) {
      ctx.beginPath();
      ctx.arc(first.x, first.y, PEN_WIDTH / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    ctx.moveTo(first.x, first.y);
    for (const point of rest) ctx.lineTo(point.x, point.y);
    ctx.stroke();
  }
  return cropToPng(canvas);
}

export async function renderTypedSignature(text: string, fontFamily: string, color: string) {
  const trimmed = text.trim();
  if (!trimmed) return null;
  // Typed names need their font ready before drawing, or the canvas falls back to a plain face.
  await document.fonts?.load(`64px ${fontFamily}`, trimmed).catch(() => undefined);
  const fontSize = 64 * SCALE;
  const measure = context(document.createElement("canvas"));
  measure.font = `${fontSize}px ${fontFamily}`;
  const canvas = document.createElement("canvas");
  // Script fonts swash past their advance width, so leave generous room and crop afterwards.
  canvas.width = Math.ceil(measure.measureText(trimmed).width + fontSize);
  canvas.height = Math.ceil(fontSize * 2);
  const ctx = context(canvas);
  ctx.font = `${fontSize}px ${fontFamily}`;
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";
  ctx.fillText(trimmed, fontSize / 2, canvas.height / 2);
  return cropToPng(canvas);
}
