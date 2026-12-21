/**
 * Synthetic JPEG headers: just enough structure (SOI, optional EXIF, SOF0,
 * SOS, EOI) for size and orientation parsing and for pdf-lib to embed. They
 * carry no real image data.
 */

type JpegOptions = { width?: number; height?: number; orientation?: number; littleEndian?: boolean };

function exifSegment(orientation: number, little: boolean): number[] {
  const u16 = (n: number) => (little ? [n & 0xff, n >> 8] : [n >> 8, n & 0xff]);
  const u32 = (n: number) => (little ? [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, n >>> 24] : [n >>> 24, (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff]);
  const tiff = [
    ...(little ? [0x49, 0x49] : [0x4d, 0x4d]),
    ...u16(42),
    ...u32(8),
    ...u16(1), // one IFD entry
    ...u16(0x0112), // Orientation
    ...u16(3), // SHORT
    ...u32(1),
    ...u16(orientation),
    0,
    0,
    ...u32(0), // no next IFD
  ];
  const body = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
  const length = body.length + 2;
  return [0xff, 0xe1, length >> 8, length & 0xff, ...body];
}

export function makeJpeg({ width = 40, height = 30, orientation, littleEndian = false }: JpegOptions = {}): Uint8Array {
  const sof = [0xff, 0xc0, 0, 17, 8, height >> 8, height & 0xff, width >> 8, width & 0xff, 3, 1, 0x11, 0, 2, 0x11, 1, 3, 0x11, 1];
  const sos = [0xff, 0xda, 0, 12, 3, 1, 0, 2, 0x11, 3, 0x11, 0, 0x3f, 0];
  return Uint8Array.from([
    0xff,
    0xd8,
    ...(orientation === undefined ? [] : exifSegment(orientation, littleEndian)),
    ...sof,
    ...sos,
    0x00,
    0xff,
    0xd9,
  ]);
}

export function makeJpegFile(name: string, options?: JpegOptions): File {
  return new File([makeJpeg(options).slice().buffer], name, { type: "image/jpeg" });
}
