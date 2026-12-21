/** Reads a PDF's properties in the browser. Nothing is uploaded. */

import { loadDocument } from "@/features/pdf-tools/shared/utils/pdf-document";
import { hasPdfHeader } from "@/features/pdf-tools/shared/utils/validate-pdf";

export type PageSizeGroup = { label: string; widthPt: number; heightPt: number; pages: number };

export type PdfInfo = {
  fileSize: number;
  version: string | null;
  encrypted: boolean;
  /** Fields below are only known for files that aren't password-protected. */
  pageCount?: number;
  pageSizes?: PageSizeGroup[];
  formFields?: number;
  metadata?: { label: string; value: string }[];
};

export class PdfInfoError extends Error {
  constructor(readonly code: "not-pdf" | "unreadable") {
    super(code);
    this.name = "PdfInfoError";
  }
}

const NAMED_SIZES: readonly { name: string; width: number; height: number }[] = [
  { name: "A3", width: 842, height: 1191 },
  { name: "A4", width: 595, height: 842 },
  { name: "A5", width: 420, height: 595 },
  { name: "Letter", width: 612, height: 792 },
  { name: "Legal", width: 612, height: 1008 },
  { name: "Tabloid", width: 792, height: 1224 },
];
/** Points of slack, since generators round page sizes differently. */
const SIZE_TOLERANCE = 3;
const MM_PER_PT = 25.4 / 72;

/** "A4 portrait · 210 × 297 mm", or just the size in mm when it has no common name. */
export function describePageSize(widthPt: number, heightPt: number): string {
  const short = Math.min(widthPt, heightPt);
  const long = Math.max(widthPt, heightPt);
  const named = NAMED_SIZES.find(
    (size) => Math.abs(size.width - short) <= SIZE_TOLERANCE && Math.abs(size.height - long) <= SIZE_TOLERANCE,
  );
  const mm = `${Math.round(widthPt * MM_PER_PT)} × ${Math.round(heightPt * MM_PER_PT)} mm`;
  if (!named) return mm;
  const orientation = widthPt > heightPt ? "landscape" : "portrait";
  return `${named.name} ${orientation} · ${mm}`;
}

/** Reads "1.7" from the "%PDF-1.7" header. */
export function readPdfVersion(head: Uint8Array): string | null {
  const text = new TextDecoder("latin1").decode(head.slice(0, 1024));
  return /%PDF-(\d\.\d)/.exec(text)?.[1] ?? null;
}

function formatDate(date: Date | undefined): string | null {
  if (!date || Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export async function readPdfInfo(file: Blob): Promise<PdfInfo> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!hasPdfHeader(bytes)) throw new PdfInfoError("not-pdf");
  const version = readPdfVersion(bytes);

  const loaded = await loadDocument(bytes.slice().buffer);
  if (loaded.status === "unreadable") throw new PdfInfoError("unreadable");
  if (loaded.status === "encrypted") return { fileSize: file.size, version, encrypted: true };
  const doc = loaded.doc;

  const groups = new Map<string, PageSizeGroup>();
  for (const page of doc.getPages()) {
    // Rotation swaps how the page is shown, so report the size as viewed.
    const { width, height } = page.getSize();
    const turned = page.getRotation().angle % 180 !== 0;
    const widthPt = turned ? height : width;
    const heightPt = turned ? width : height;
    const label = describePageSize(widthPt, heightPt);
    const group = groups.get(label);
    if (group) group.pages += 1;
    else groups.set(label, { label, widthPt, heightPt, pages: 1 });
  }

  let formFields = 0;
  try {
    formFields = doc.getForm().getFields().length;
  } catch {
    // A malformed form dictionary shouldn't hide the rest of the information.
  }

  const metadata = [
    { label: "Title", value: doc.getTitle() },
    { label: "Author", value: doc.getAuthor() },
    { label: "Subject", value: doc.getSubject() },
    { label: "Keywords", value: doc.getKeywords() },
    { label: "Created with", value: doc.getCreator() },
    { label: "PDF producer", value: doc.getProducer() },
    { label: "Created", value: formatDate(doc.getCreationDate()) },
    { label: "Modified", value: formatDate(doc.getModificationDate()) },
  ].flatMap(({ label, value }) => (value && value.trim() ? [{ label, value: value.trim() }] : []));

  return {
    fileSize: file.size,
    version,
    encrypted: false,
    pageCount: doc.getPageCount(),
    pageSizes: [...groups.values()],
    formFields,
    metadata,
  };
}
