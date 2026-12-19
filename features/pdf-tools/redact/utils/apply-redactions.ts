/**
 * Browser-side redaction. Nothing is uploaded.
 *
 * Every page with a redaction is rendered to pixels, the boxes are painted
 * black on those pixels, and the page is replaced by that image alone, so the
 * text, images and drawings underneath no longer exist in the file. Pages
 * without redactions are copied unchanged. The output is a new document, so
 * the original's metadata, bookmarks, attachments and unused objects are left
 * behind.
 */

import type { PDFDocument, PDFObject, PDFRef } from "pdf-lib";
import type { Rect } from "@/features/pdf-tools/shared/utils/coords";
import { loadDocument, loadPdfLib, yieldToBrowser } from "@/features/pdf-tools/shared/utils/pdf-document";
import { openRasterDocument, type RasterDocument } from "@/features/pdf-tools/shared/utils/render-pdf-page";
import { rectsByPage, searchTerms, type Redaction } from "./redactions";
import { verifyRedactions } from "./verify-redactions";

export type RedactErrorCode = "encrypted" | "unreadable" | "aborted" | "failed" | "leftover";

export class RedactError extends Error {
  /** For "leftover": the 0-based pages where searched text was still found. */
  readonly pages: readonly number[];

  constructor(
    readonly code: RedactErrorCode,
    pages: readonly number[] = [],
  ) {
    super(code);
    this.name = "RedactError";
    this.pages = pages;
  }
}

export type RedactProgress = { pagesDone: number; pagesTotal: number };

type RedactOptions = {
  signal?: AbortSignal;
  onProgress?: (progress: RedactProgress) => void;
};

export type RedactOutput = { bytes: Uint8Array; pageCount: number; flattenedPages: number[] };

/** About 200 DPI: sharp enough to read and print small text. */
export const REDACT_SCALE = 200 / 72;
/** Keeps very large pages within what browsers can allocate for one canvas. */
const MAX_PIXELS = 16_000_000;

export function renderScale(width: number, height: number) {
  const area = width * height;
  return area > 0 ? Math.min(REDACT_SCALE, Math.sqrt(MAX_PIXELS / area)) : REDACT_SCALE;
}

type PdfLib = Awaited<ReturnType<typeof loadPdfLib>>;

/**
 * Cuts references from the pages that are kept to the pages being flattened.
 * pdf-lib copies everything a page refers to, so a link, a form field or an
 * article thread pointing at a flattened page would otherwise bring that
 * page's original content into the output.
 */
function detachKeptPages(lib: PdfLib, doc: PDFDocument, flattened: ReadonlySet<number>) {
  const { PDFArray, PDFDict, PDFName, PDFNull, PDFRef: Ref, PDFStream } = lib;
  const pages = doc.getPages();
  const forbidden = new Set<PDFRef>();
  pages.forEach((page, index) => {
    if (!flattened.has(index)) return;
    forbidden.add(page.ref);
    for (const annot of page.node.Annots()?.asArray() ?? []) if (annot instanceof Ref) forbidden.add(annot);
  });

  const isPageTreeNode = (object: PDFObject | undefined) => {
    if (!(object instanceof PDFDict)) return false;
    const type = object.get(PDFName.of("Type"));
    return type === PDFName.of("Page") || type === PDFName.of("Pages");
  };
  const blocked = (value: PDFObject) => value instanceof Ref && (forbidden.has(value) || isPageTreeNode(doc.context.lookup(value)));

  const seen = new Set<PDFObject>();
  const strip = (object: PDFObject | undefined) => {
    if (!object || seen.has(object)) return;
    seen.add(object);
    // Other pages are handled from their own /Annots; walking into them would reach the page tree.
    if (isPageTreeNode(object)) return;
    if (object instanceof PDFDict) {
      for (const [key, value] of object.entries()) {
        if (blocked(value)) object.delete(key);
        else strip(value instanceof Ref ? doc.context.lookup(value) : value);
      }
    } else if (object instanceof PDFArray) {
      for (let i = 0; i < object.size(); i++) {
        const value = object.get(i);
        if (blocked(value)) object.set(i, PDFNull);
        else strip(value instanceof Ref ? doc.context.lookup(value) : value);
      }
    } else if (object instanceof PDFStream) {
      strip(object.dict);
    }
  };

  pages.forEach((page, index) => {
    if (flattened.has(index)) return;
    // Article beads link pages together through threads.
    page.node.delete(PDFName.of("B"));
    const annots = page.node.Annots();
    if (!annots) return;
    for (let i = annots.size() - 1; i >= 0; i--) {
      const ref = annots.get(i);
      if (ref instanceof Ref && forbidden.has(ref)) {
        annots.remove(i);
        continue;
      }
      const annot = doc.context.lookup(ref);
      if (!(annot instanceof PDFDict)) continue;
      // /P names the annotation's page, and a widget's /Parent is its form field, whose other widgets may sit on flattened pages.
      annot.delete(PDFName.of("P"));
      if (annot.get(PDFName.of("Subtype")) === PDFName.of("Widget")) annot.delete(PDFName.of("Parent"));
      strip(annot);
    }
  });
}

/** Counts page objects in the saved file; any beyond the page tree would be a copied original. */
async function assertNoStrayPages(lib: PdfLib, bytes: Uint8Array) {
  const { PDFDict, PDFDocument, PDFName } = lib;
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const pageObjects = doc.context
    .enumerateIndirectObjects()
    .filter(([, object]) => object instanceof PDFDict && object.get(PDFName.of("Type")) === PDFName.of("Page")).length;
  if (pageObjects !== doc.getPageCount()) throw new RedactError("failed");
}

export async function applyRedactions(
  source: ArrayBuffer,
  redactions: readonly Redaction[],
  { signal, onProgress }: RedactOptions = {},
): Promise<RedactOutput> {
  const throwIfAborted = () => {
    if (signal?.aborted) throw new RedactError("aborted");
  };

  // Checked first, so PDF.js never asks for a password.
  const loaded = await loadDocument(source);
  if (loaded.status !== "ready") throw new RedactError(loaded.status);
  const doc = loaded.doc;
  const pagesTotal = doc.getPageCount();
  const areas = new Map<number, Rect[]>([...rectsByPage(redactions)].filter(([index]) => index >= 0 && index < pagesTotal));
  if (areas.size === 0) throw new RedactError("failed");
  throwIfAborted();

  const lib = await loadPdfLib();
  const flattened = new Set(areas.keys());
  detachKeptPages(lib, doc, flattened);

  const output = await lib.PDFDocument.create({ updateMetadata: false });
  const keptIndices = doc.getPageIndices().filter((index) => !flattened.has(index));
  // One copy call, so resources shared between kept pages are written once.
  const keptPages = new Map((await output.copyPages(doc, keptIndices)).map((page, i) => [keptIndices[i], page]));

  let raster: RasterDocument;
  try {
    raster = await openRasterDocument(new Blob([source]));
  } catch {
    throw new RedactError("unreadable");
  }
  try {
    for (let index = 0; index < pagesTotal; index++) {
      throwIfAborted();
      const kept = keptPages.get(index);
      const boxes = areas.get(index);
      if (kept) {
        output.addPage(kept);
      } else if (boxes) {
        const { width, height } = doc.getPage(index).getSize();
        let rendered;
        try {
          rendered = await raster.renderPageRedacted(index, renderScale(width, height), boxes, signal);
        } catch {
          throwIfAborted();
          throw new RedactError("failed");
        }
        const image = await output.embedPng(new Uint8Array(await rendered.png.arrayBuffer()));
        const page = output.addPage([rendered.width, rendered.height]);
        page.drawImage(image, { x: 0, y: 0, width: rendered.width, height: rendered.height });
      }
      onProgress?.({ pagesDone: index + 1, pagesTotal });
      await yieldToBrowser();
    }
  } finally {
    raster.destroy();
  }

  throwIfAborted();
  const bytes = await output.save({ useObjectStreams: true });
  await assertNoStrayPages(lib, bytes);
  throwIfAborted();

  const flattenedPages = [...flattened].sort((a, b) => a - b);
  const check = await verifyRedactions(bytes, flattenedPages, searchTerms(redactions));
  if (check.status === "not-removed") throw new RedactError("failed");
  if (check.status === "leftover") throw new RedactError("leftover", check.pages);
  if (check.status === "unreadable") throw new RedactError("failed");
  return { bytes, pageCount: pagesTotal, flattenedPages };
}
