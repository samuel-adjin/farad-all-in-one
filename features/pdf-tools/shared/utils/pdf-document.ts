/**
 * Shared pdf-lib loading for the browser PDF tools. pdf-lib is imported lazily
 * so it only loads once a user adds a file.
 */

export type PdfInspection =
  | { status: "ready"; pageCount: number }
  | { status: "encrypted" }
  | { status: "unreadable" };

export const loadPdfLib = () => import("pdf-lib");

/**
 * Loads with `ignoreEncryption` and checks `isEncrypted`, because pdf-lib's
 * EncryptedPDFError does not survive an `instanceof` check.
 */
export async function loadDocument(bytes: ArrayBuffer) {
  const { PDFDocument } = await loadPdfLib();
  let doc;
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false, ignoreEncryption: true });
  } catch {
    return { status: "unreadable" } as const;
  }
  if (doc.isEncrypted) return { status: "encrypted" } as const;
  return { status: "ready", doc } as const;
}

export async function inspectPdf(bytes: ArrayBuffer): Promise<PdfInspection> {
  const loaded = await loadDocument(bytes);
  return loaded.status === "ready" ? { status: "ready", pageCount: loaded.doc.getPageCount() } : loaded;
}

/** Lets the browser paint progress and handle Cancel between pages. */
export const yieldToBrowser = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
