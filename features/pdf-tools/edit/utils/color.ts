import type { Rect } from "@/features/pdf-tools/shared/utils/coords";

export const DEFAULT_COVER = "#ffffff";
export const DEFAULT_TEXT_COLOR = "#000000";

const toHex = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, "0");

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/** "#rrggbb" to 0–1 channels for pdf-lib; anything else falls back to black. */
export function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) return { r: 0, g: 0, b: 0 };
  const [, r = "0", g = "0", b = "0"] = match;
  return { r: parseInt(r, 16) / 255, g: parseInt(g, 16) / 255, b: parseInt(b, 16) / 255 };
}

/**
 * The most common colour in RGBA pixel data, bucketed so anti-aliasing noise
 * doesn't win. Used to guess a page's background behind a text line.
 */
export function dominantColor(data: ArrayLike<number>): string {
  const counts = new Map<number, { count: number; r: number; g: number; b: number }>();
  for (let i = 0; i + 3 < data.length; i += 4) {
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    const a = data[i + 3] ?? 0;
    if (a < 128) continue;
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const bucket = counts.get(key) ?? { count: 0, r: 0, g: 0, b: 0 };
    bucket.count += 1;
    bucket.r += r;
    bucket.g += g;
    bucket.b += b;
    counts.set(key, bucket);
  }
  let best: { count: number; r: number; g: number; b: number } | undefined;
  for (const bucket of counts.values()) if (!best || bucket.count > best.count) best = bucket;
  if (!best) return DEFAULT_COVER;
  return rgbToHex(best.r / best.count, best.g / best.count, best.b / best.count);
}

/**
 * Samples a thin ring just outside `area` (in rendered CSS pixels) of the page
 * preview. Falls back to white when the image can't be read.
 */
export function sampleCoverColor(image: HTMLImageElement | null, area: Rect, displayWidth: number): string {
  if (!image?.complete || !image.naturalWidth || displayWidth <= 0) return DEFAULT_COVER;
  try {
    const ratio = image.naturalWidth / displayWidth;
    const pad = 3;
    const x = Math.max(0, Math.floor((area.x - pad) * ratio));
    const y = Math.max(0, Math.floor((area.y - pad) * ratio));
    const w = Math.min(image.naturalWidth - x, Math.ceil((area.width + pad * 2) * ratio));
    const h = Math.min(image.naturalHeight - y, Math.ceil((area.height + pad * 2) * ratio));
    if (w <= 0 || h <= 0) return DEFAULT_COVER;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return DEFAULT_COVER;
    context.drawImage(image, x, y, w, h, 0, 0, w, h);
    const { data } = context.getImageData(0, 0, w, h);
    // Keep only the outer ring, where the background shows.
    const ring: number[] = [];
    const edge = Math.max(1, Math.round(pad * ratio));
    for (let row = 0; row < h; row++) {
      for (let col = 0; col < w; col++) {
        if (row >= edge && row < h - edge && col >= edge && col < w - edge) continue;
        const i = (row * w + col) * 4;
        ring.push(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0, data[i + 3] ?? 0);
      }
    }
    canvas.width = 0;
    canvas.height = 0;
    return dominantColor(ring);
  } catch {
    // A canvas can refuse to read pixels (e.g. memory limits); white is a safe guess.
    return DEFAULT_COVER;
  }
}
