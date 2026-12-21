/** Image checks based on the file's real bytes; the name and MIME type are not trusted. */

export const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
export const IMAGE_INPUT_ACCEPT = "image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp";

export type ImageType = "png" | "jpeg" | "webp";
export type ImageRejectReason = "too-large" | "not-image";
export type ImageFileCheck = { ok: true; type: ImageType } | { ok: false; reason: ImageRejectReason };

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export function sniffImageType(bytes: Uint8Array): ImageType | null {
  if (PNG_MAGIC.every((byte, i) => bytes[i] === byte)) return "png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "webp";
  return null;
}

export async function checkImageFile(file: Blob, maxBytes = MAX_IMAGE_BYTES): Promise<ImageFileCheck> {
  if (file.size > maxBytes) return { ok: false, reason: "too-large" };
  const type = sniffImageType(new Uint8Array(await file.slice(0, 16).arrayBuffer()));
  return type ? { ok: true, type } : { ok: false, reason: "not-image" };
}

/** Decodes with EXIF rotation applied, so phone photos come out upright. */
export function decodeImage(file: Blob): Promise<ImageBitmap> {
  return createImageBitmap(file, { imageOrientation: "from-image" });
}

export type OutputFormat = "jpeg" | "png" | "webp";

export const OUTPUT_FORMATS: readonly { value: OutputFormat; label: string; extension: string; mime: string }[] = [
  { value: "jpeg", label: "JPG", extension: "jpg", mime: "image/jpeg" },
  { value: "png", label: "PNG", extension: "png", mime: "image/png" },
  { value: "webp", label: "WebP", extension: "webp", mime: "image/webp" },
];

export function formatInfo(format: OutputFormat) {
  const info = OUTPUT_FORMATS.find((item) => item.value === format);
  if (!info) throw new Error(`Unknown format ${format}`);
  return info;
}

/** "holiday.png" + "-resized" + jpg → "holiday-resized.jpg", with unsafe characters removed. */
export function outputFileName(original: string, suffix: string, extension: string): string {
  const base =
    original
      .replace(/\.[a-z0-9]+$/i, "")
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "")
      .trim() || "image";
  return `${base}${suffix}.${extension}`;
}
