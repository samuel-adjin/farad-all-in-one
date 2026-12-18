import { PDFDocument } from "pdf-lib";

/** Builds a synthetic PDF with the given number of blank pages. */
export async function makePdf(pages: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([200, 200]);
  return doc.save();
}

export async function makePdfFile(name: string, pages: number): Promise<File> {
  const bytes = await makePdf(pages);
  return new File([bytes.slice().buffer], name, { type: "application/pdf" });
}

/** A file that claims to be a PDF by name and MIME type but is not. */
export function makeFakePdfFile(name = "fake.pdf"): File {
  return new File(["hello, not a pdf"], name, { type: "application/pdf" });
}

/** A PDF whose trailer declares encryption, which is how readers detect a password. */
export async function makeEncryptedPdfFile(name: string): Promise<File> {
  const { PDFName } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  doc.addPage([200, 200]);
  doc.context.trailerInfo.Encrypt = doc.context.register(doc.context.obj({ Filter: PDFName.of("Standard") }));
  const bytes = await doc.save({ useObjectStreams: false });
  return new File([bytes.slice().buffer], name, { type: "application/pdf" });
}

/** A valid 1×1 PNG. */
export const TINY_PNG = Uint8Array.from(
  atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="),
  (char) => char.charCodeAt(0),
);

export function makePngFile(name = "logo.png"): File {
  return new File([TINY_PNG.slice().buffer], name, { type: "image/png" });
}
