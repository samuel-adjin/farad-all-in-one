export type LogoFormat = "png" | "jpg";

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPG = [0xff, 0xd8, 0xff];

/** Detects PNG or JPEG from the file's first bytes; the name and MIME type are not trusted. */
export function detectLogoFormat(bytes: Uint8Array): LogoFormat | null {
  const starts = (signature: number[]) => signature.every((byte, index) => bytes[index] === byte);
  if (starts(PNG)) return "png";
  if (starts(JPG)) return "jpg";
  return null;
}
