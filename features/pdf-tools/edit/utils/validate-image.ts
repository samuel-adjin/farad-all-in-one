/**
 * Checks an image's real bytes (never its name or MIME type) and reads its
 * pixel size from the header, so no decoding is needed.
 */

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const IMAGE_ACCEPT = "image/png,image/jpeg,.png,.jpg,.jpeg";

export type ImageFormat = "png" | "jpg";
export type ImageInfo = { format: ImageFormat; width: number; height: number };
export type ImageCheck = { ok: true; info: ImageInfo } | { ok: false; reason: "too-large" | "not-image" | "unreadable" };

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
// Start-of-frame markers that carry the image size (excludes DHT 0xC4, JPG 0xC8, DAC 0xCC).
const JPEG_SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

function pngSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 24) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

function jpegSize(bytes: Uint8Array): { width: number; height: number } | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 2;
  while (offset + 9 < bytes.length) {
    if (bytes[offset] !== 0xff) return null;
    const marker = bytes[offset + 1] ?? 0;
    // Fill bytes and standalone markers have no length.
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      offset += 2;
      continue;
    }
    const length = view.getUint16(offset + 2);
    if (JPEG_SOF.has(marker)) return { height: view.getUint16(offset + 5), width: view.getUint16(offset + 7) };
    offset += 2 + length;
  }
  return null;
}

export function readImageInfo(bytes: Uint8Array): ImageInfo | null {
  let size: { width: number; height: number } | null = null;
  let format: ImageFormat | null = null;
  if (PNG_MAGIC.every((byte, i) => bytes[i] === byte)) {
    format = "png";
    size = pngSize(bytes);
  } else if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    format = "jpg";
    size = jpegSize(bytes);
  }
  if (!format || !size || size.width <= 0 || size.height <= 0) return null;
  return { format, ...size };
}

export async function checkImageFile(file: Blob, maxBytes = MAX_IMAGE_BYTES): Promise<ImageCheck> {
  if (file.size > maxBytes) return { ok: false, reason: "too-large" };
  // JPEG size markers can follow large EXIF blocks, so read up to 256 KB of header.
  const head = new Uint8Array(await file.slice(0, 256 * 1024).arrayBuffer());
  const isPng = PNG_MAGIC.every((byte, i) => head[i] === byte);
  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  if (!isPng && !isJpeg) return { ok: false, reason: "not-image" };
  const info = readImageInfo(head);
  return info ? { ok: true, info } : { ok: false, reason: "unreadable" };
}
