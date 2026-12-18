/** Upper bound on files in one merge, to protect browser memory. */
export const MAX_MERGE_FILES = 50;

/** The PDF spec allows the header anywhere in the first 1024 bytes. */
const HEADER_SCAN_BYTES = 1024;
const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d]; // "%PDF-"

export type RejectReason = "too-large" | "not-pdf" | "too-many";

export type FileCheck = { ok: true } | { ok: false; reason: RejectReason };

export function hasPdfHeader(bytes: Uint8Array): boolean {
  const end = Math.min(bytes.length, HEADER_SCAN_BYTES) - PDF_MAGIC.length;
  for (let i = 0; i <= end; i++) {
    if (PDF_MAGIC.every((byte, j) => bytes[i + j] === byte)) return true;
  }
  return false;
}

/**
 * Checks size first (cheap), then the file's actual bytes. MIME type and
 * extension are not trusted.
 */
export async function checkPdfFile(file: Blob, maxBytes: number): Promise<FileCheck> {
  if (file.size > maxBytes) return { ok: false, reason: "too-large" };
  const head = new Uint8Array(await file.slice(0, HEADER_SCAN_BYTES).arrayBuffer());
  return hasPdfHeader(head) ? { ok: true } : { ok: false, reason: "not-pdf" };
}
