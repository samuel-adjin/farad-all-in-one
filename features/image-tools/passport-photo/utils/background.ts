import { computeMatte, decontaminate } from "./matte";

/** The matte is computed at most this size; the photo itself keeps full resolution. */
const MATTE_MAX_SIDE = 2000;

export type PhotoImage = ImageBitmap | HTMLCanvasElement;

export const BACKGROUND_COLORS = [
  { value: "#ffffff", label: "White" },
  { value: "#eeeeee", label: "Light grey" },
  { value: "#dbe9f7", label: "Light blue" },
] as const;

export const KEEP_BACKGROUND = "original";

function context(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas is not available.");
  return ctx;
}

/**
 * Replaces everything outside the person with a flat colour. The coarse model
 * mask is scaled to full size; along its edge, wall-coloured pixels are cut
 * by colour and the old wall colour is removed from what remains.
 */
export function replaceBackground(
  image: PhotoImage,
  mask: HTMLCanvasElement,
  color: string,
  /** 0..1: how aggressively wall-coloured edge pixels are removed. */
  strength = 0.5,
): HTMLCanvasElement {
  const { width, height } = image;
  const scale = Math.min(1, MATTE_MAX_SIDE / Math.max(width, height));
  const matteWidth = Math.max(1, Math.round(width * scale));
  const matteHeight = Math.max(1, Math.round(height * scale));

  // Matte on a (possibly smaller) copy, so large photos don't exhaust memory.
  const small = document.createElement("canvas");
  small.width = matteWidth;
  small.height = matteHeight;
  const smallCtx = context(small);
  smallCtx.imageSmoothingQuality = "high";
  smallCtx.drawImage(mask, 0, 0, matteWidth, matteHeight);
  const maskData = smallCtx.getImageData(0, 0, matteWidth, matteHeight).data;
  const confidence = new Float32Array(matteWidth * matteHeight);
  for (let i = 0; i < confidence.length; i++) confidence[i] = (maskData[i * 4 + 3] ?? 0) / 255;
  smallCtx.clearRect(0, 0, matteWidth, matteHeight);
  smallCtx.drawImage(image, 0, 0, matteWidth, matteHeight);
  const smallPixels = smallCtx.getImageData(0, 0, matteWidth, matteHeight);
  const matte = computeMatte(smallPixels.data, confidence, matteWidth, matteHeight, strength, Math.max(mask.width, mask.height));

  // Scale the alpha up to the photo's size.
  for (let i = 0; i < matte.alpha.length; i++) {
    smallPixels.data[i * 4] = 0;
    smallPixels.data[i * 4 + 1] = 0;
    smallPixels.data[i * 4 + 2] = 0;
    smallPixels.data[i * 4 + 3] = matte.alpha[i] ?? 0;
  }
  smallCtx.putImageData(smallPixels, 0, 0);
  const alphaCanvas = document.createElement("canvas");
  alphaCanvas.width = width;
  alphaCanvas.height = height;
  const alphaCtx = context(alphaCanvas);
  alphaCtx.imageSmoothingQuality = "high";
  alphaCtx.drawImage(small, 0, 0, width, height);
  const fullAlphaData = alphaCtx.getImageData(0, 0, width, height).data;
  const alpha = new Uint8ClampedArray(width * height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = fullAlphaData[i * 4 + 3] ?? 0;

  // Clean edge colours at full resolution, then apply the alpha.
  const person = document.createElement("canvas");
  person.width = width;
  person.height = height;
  const personCtx = context(person);
  personCtx.drawImage(image, 0, 0);
  const pixels = personCtx.getImageData(0, 0, width, height);
  decontaminate(pixels.data, alpha, width, (x, y) => matte.wallAt(x * scale, y * scale));
  for (let i = 0; i < alpha.length; i++) pixels.data[i * 4 + 3] = alpha[i] ?? 0;
  personCtx.putImageData(pixels, 0, 0);

  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const ctx = context(out);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(person, 0, 0);
  return out;
}

/** Accepts #rgb or #rrggbb from the colour picker. */
export function isHexColor(value: string): boolean {
  return /^#(?:[0-9a-f]{3}){1,2}$/i.test(value);
}
