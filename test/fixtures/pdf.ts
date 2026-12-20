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

/**
 * A synthetic two-page form: name, notes (multiline), agree (checkbox),
 * plan (radio), country (dropdown), a read-only reference and a signature field.
 */
export async function makeFormPdf(): Promise<Uint8Array> {
  const { PDFName, PDFString } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const first = doc.addPage([300, 400]);
  const second = doc.addPage([300, 400]);
  const form = doc.getForm();

  const name = form.createTextField("applicant.full_name");
  name.addToPage(first, { x: 20, y: 340, width: 200, height: 20 });
  name.acroField.dict.set(PDFName.of("TU"), PDFString.of("Full name"));
  name.enableRequired();
  name.setMaxLength(40);

  const notes = form.createTextField("notes");
  notes.enableMultiline();
  notes.addToPage(first, { x: 20, y: 240, width: 200, height: 60 });

  const agree = form.createCheckBox("agree");
  agree.addToPage(first, { x: 20, y: 200, width: 14, height: 14 });

  const plan = form.createRadioGroup("plan");
  plan.addOptionToPage("Basic", first, { x: 20, y: 160, width: 14, height: 14 });
  plan.addOptionToPage("Plus", first, { x: 60, y: 160, width: 14, height: 14 });

  const country = form.createDropdown("country");
  country.addOptions(["Canada", "Mexico"]);
  country.addToPage(first, { x: 20, y: 120, width: 120, height: 20 });

  const reference = form.createTextField("reference");
  reference.setText("REF-1");
  reference.enableReadOnly();
  reference.addToPage(first, { x: 20, y: 80, width: 120, height: 20 });

  // pdf-lib can't create signature fields, so build a bare /FT /Sig widget by hand.
  const widget = doc.context.obj({
    Type: "Annot",
    Subtype: "Widget",
    FT: "Sig",
    T: PDFString.of("signature"),
    Rect: [20, 40, 220, 80],
    P: second.ref,
    F: 4,
  });
  const widgetRef = doc.context.register(widget);
  second.node.addAnnot(widgetRef);
  form.acroForm.addField(widgetRef);

  return doc.save();
}

export async function makeFormPdfFile(name: string): Promise<File> {
  const bytes = await makeFormPdf();
  return new File([bytes.slice().buffer], name, { type: "application/pdf" });
}
