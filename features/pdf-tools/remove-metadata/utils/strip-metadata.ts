import type { PDFDict as PDFDictType, PDFDocument, PDFObject } from "pdf-lib";
import { loadDocument, loadPdfLib, yieldToBrowser } from "@/features/pdf-tools/shared/utils/pdf-document";

export type MetadataField = { key: string; label: string; value: string };

export type MetadataReport = {
  pageCount: number;
  /** Entries in the document information dictionary (author, title, dates…). */
  fields: MetadataField[];
  /** An XMP metadata stream on the document, a page or an embedded object. */
  hasXmp: boolean;
  /** The trailer /ID, which can match a file to its other copies. */
  hasDocumentId: boolean;
  /** Private application data, e.g. Illustrator or Acrobat editing state. */
  hasPieceInfo: boolean;
  /** Saved versions still in the file, counting the current one. */
  revisions: number;
};

export type StripResult = { bytes: Uint8Array; pageCount: number; removed: string[] };

export type MetadataErrorCode = "encrypted" | "unreadable" | "aborted";

export class MetadataError extends Error {
  constructor(readonly code: MetadataErrorCode) {
    super(code);
    this.name = "MetadataError";
  }
}

const LABELS: Record<string, string> = {
  Title: "Title",
  Author: "Author",
  Subject: "Subject",
  Keywords: "Keywords",
  Creator: "Created with",
  Producer: "PDF producer",
  CreationDate: "Created",
  ModDate: "Last modified",
  Trapped: "Trapped",
};

const DATE_KEYS = new Set(["CreationDate", "ModDate"]);

export function hasMetadata(report: MetadataReport) {
  return report.fields.length > 0 || report.hasXmp || report.hasDocumentId || report.hasPieceInfo || report.revisions > 1;
}

/** Plain-language list of what a report says will be removed. */
export function describeRemovals(report: MetadataReport): string[] {
  const removed = report.fields.map((field) => field.label);
  if (report.hasXmp) removed.push("XMP metadata");
  if (report.hasDocumentId) removed.push("Document ID");
  if (report.hasPieceInfo) removed.push("Editing app data");
  if (report.revisions > 1) removed.push(report.revisions === 2 ? "1 earlier saved version" : `${report.revisions - 1} earlier saved versions`);
  return removed;
}

/**
 * Each save that appends to a PDF (an incremental update) ends with its own
 * %%EOF, and keeps the previous content in the file. A linearized ("fast web
 * view") file has an extra %%EOF without being an edit, so it is discounted.
 */
export function countRevisions(bytes: Uint8Array) {
  const text = new TextDecoder("latin1").decode(bytes);
  const eofs = text.match(/%%EOF/g)?.length ?? 0;
  const linearized = /\/Linearized\b/.test(text.slice(0, 1024));
  return Math.max(1, eofs - (linearized ? 1 : 0));
}

async function load(bytes: ArrayBuffer) {
  const loaded = await loadDocument(bytes);
  if (loaded.status !== "ready") throw new MetadataError(loaded.status);
  return loaded.doc;
}

async function infoDict(doc: PDFDocument) {
  const { PDFDict } = await loadPdfLib();
  const info = doc.context.trailerInfo.Info;
  const dict = info ? doc.context.lookup(info) : undefined;
  return dict instanceof PDFDict ? dict : undefined;
}

async function formatValue(key: string, value: PDFObject | undefined) {
  const { PDFString, PDFHexString, PDFName } = await loadPdfLib();
  if (value instanceof PDFString || value instanceof PDFHexString) {
    if (DATE_KEYS.has(key)) {
      try {
        return value.decodeDate().toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
      } catch {
        // Not a valid PDF date; show the raw text instead.
      }
    }
    return value.decodeText();
  }
  if (value instanceof PDFName) return value.decodeText();
  return value ? value.toString() : "";
}

/** Visits every object reachable from the trailer, i.e. what a reader can see. */
async function reachableObjects(doc: PDFDocument) {
  const { PDFRef, PDFDict, PDFArray, PDFStream } = await loadPdfLib();
  const seen = new Set<string>();
  const { Root, Info, ID } = doc.context.trailerInfo;
  const stack = [Root, Info, ID].filter((object): object is PDFObject => object !== undefined);

  while (stack.length) {
    const current = stack.pop();
    if (current instanceof PDFRef) {
      const tag = current.tag;
      if (seen.has(tag)) continue;
      seen.add(tag);
      const target = doc.context.lookup(current);
      if (target) stack.push(target);
    } else if (current instanceof PDFStream) {
      stack.push(current.dict);
    } else if (current instanceof PDFDict) {
      for (const [, value] of current.entries()) stack.push(value);
    } else if (current instanceof PDFArray) {
      stack.push(...current.asArray());
    }
  }
  return seen;
}

async function scanDictionaries(doc: PDFDocument) {
  const { PDFDict, PDFStream, PDFName } = await loadPdfLib();
  const metadataKey = PDFName.of("Metadata");
  const pieceInfoKey = PDFName.of("PieceInfo");
  const reachable = await reachableObjects(doc);
  let hasXmp = false;
  let hasPieceInfo = false;
  const dicts: PDFDictType[] = [doc.catalog];
  for (const [ref, object] of doc.context.enumerateIndirectObjects()) {
    if (!reachable.has(ref.tag)) continue;
    const dict = object instanceof PDFStream ? object.dict : object;
    if (dict instanceof PDFDict) dicts.push(dict);
  }
  for (const dict of dicts) {
    if (dict.has(metadataKey)) hasXmp = true;
    if (dict.has(pieceInfoKey)) hasPieceInfo = true;
  }
  return { hasXmp, hasPieceInfo, dicts, metadataKey, pieceInfoKey };
}

export async function readMetadata(bytes: ArrayBuffer): Promise<MetadataReport> {
  const doc = await load(bytes);
  const fields: MetadataField[] = [];
  const info = await infoDict(doc);
  if (info) {
    for (const [name, raw] of info.entries()) {
      const key = name.decodeText();
      const value = (await formatValue(key, doc.context.lookup(raw))).trim();
      if (value) fields.push({ key, label: LABELS[key] ?? key, value });
    }
  }
  const { hasXmp, hasPieceInfo } = await scanDictionaries(doc);
  return {
    pageCount: doc.getPageCount(),
    fields,
    hasXmp,
    hasDocumentId: doc.context.trailerInfo.ID !== undefined,
    hasPieceInfo,
    revisions: countRevisions(new Uint8Array(bytes)),
  };
}

/**
 * Returns a copy with the information dictionary, XMP streams, private app
 * data and document ID removed. The file is rewritten from scratch, so earlier
 * saved versions and any objects nothing refers to are dropped too. Page
 * content, annotations and form values are left as they are.
 */
export async function stripMetadata(bytes: ArrayBuffer, { signal }: { signal?: AbortSignal } = {}): Promise<StripResult> {
  const checkAbort = () => {
    if (signal?.aborted) throw new MetadataError("aborted");
  };
  checkAbort();
  const report = await readMetadata(bytes);
  const removed = describeRemovals(report);
  const doc = await load(bytes);
  await yieldToBrowser();
  checkAbort();

  const { context } = doc;
  context.trailerInfo.Info = undefined;
  context.trailerInfo.ID = undefined;

  const { dicts, metadataKey, pieceInfoKey } = await scanDictionaries(doc);
  for (const dict of dicts) {
    dict.delete(metadataKey);
    dict.delete(pieceInfoKey);
  }
  await yieldToBrowser();
  checkAbort();

  // pdf-lib writes every object it parsed, referenced or not. Delete the
  // orphans (old info dictionaries, XMP streams, replaced objects).
  const reachable = await reachableObjects(doc);
  for (const [ref] of context.enumerateIndirectObjects()) {
    if (!reachable.has(ref.tag)) context.delete(ref);
  }
  await yieldToBrowser();
  checkAbort();

  // updateMetadata was off at load, so save() won't add a Producer or dates back.
  const output = await doc.save();
  checkAbort();
  return { bytes: output, pageCount: doc.getPageCount(), removed };
}
