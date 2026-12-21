import { formatInfo, type OutputFormat } from "./image-file";

export type Size = { width: number; height: number };

/** Draws the source at the given size and encodes it. JPEG has no transparency, so it gets a white background. */
export async function encodeImage(
  source: CanvasImageSource,
  size: Size,
  format: OutputFormat,
  quality: number,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(size.width));
  canvas.height = Math.max(1, Math.round(size.height));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available.");
  if (format === "jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const { mime } = formatInfo(format);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));
  // Browsers without WebP encoding fall back to PNG silently; treat that as a failure.
  if (!blob || blob.type !== mime) throw new Error(`Your browser can’t save ${formatInfo(format).label} images.`);
  return blob;
}

/** Scales a size to fit inside max bounds without enlarging it. */
export function fitWithin(size: Size, max: Partial<Size>): Size {
  const ratio = Math.min(1, (max.width ?? Infinity) / size.width, (max.height ?? Infinity) / size.height);
  return { width: Math.round(size.width * ratio), height: Math.round(size.height * ratio) };
}
