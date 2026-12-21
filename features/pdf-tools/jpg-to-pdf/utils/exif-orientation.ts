/**
 * Phone cameras store photos sideways and record the turn in an EXIF
 * orientation tag. Browsers honour it on screen but PDF does not, so the
 * rotation is read here and applied when drawing. Mirrored orientations
 * (2, 4, 5, 7) are rare and treated as their unmirrored rotation.
 */

export type Rotation = 0 | 90 | 180 | 270;

const ROTATION_BY_ORIENTATION: Record<number, Rotation> = { 1: 0, 2: 0, 3: 180, 4: 180, 5: 90, 6: 90, 7: 270, 8: 270 };

/** Clockwise rotation needed to show a JPEG upright; 0 when there is no tag. */
export function readJpegRotation(bytes: Uint8Array): Rotation {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return 0;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) return 0;
    const marker = bytes[offset + 1] ?? 0;
    // Start of scan: image data follows and no more metadata segments.
    if (marker === 0xda) return 0;
    const length = view.getUint16(offset + 2);
    if (marker === 0xe1) {
      const rotation = rotationFromExif(view, offset + 4, Math.min(offset + 2 + length, bytes.length));
      if (rotation !== null) return rotation;
    }
    offset += 2 + length;
  }
  return 0;
}

function rotationFromExif(view: DataView, start: number, end: number): Rotation | null {
  // "Exif\0\0"
  if (end - start < 14 || view.getUint32(start) !== 0x45786966 || view.getUint16(start + 4) !== 0) return null;
  const tiff = start + 6;
  const little = view.getUint16(tiff) === 0x4949;
  const u16 = (at: number) => view.getUint16(at, little);
  const u32 = (at: number) => view.getUint32(at, little);
  if (u16(tiff + 2) !== 42) return null;
  const ifd = tiff + u32(tiff + 4);
  if (ifd + 2 > end) return null;
  const count = u16(ifd);
  for (let i = 0; i < count; i++) {
    const entry = ifd + 2 + i * 12;
    if (entry + 12 > end) return null;
    if (u16(entry) === 0x0112) return ROTATION_BY_ORIENTATION[u16(entry + 8)] ?? 0;
  }
  return null;
}
