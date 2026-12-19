import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  decodePDFRawStream,
  PDFArray,
  PDFContentStream,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
  StandardFonts,
} from "pdf-lib";
import { makeEncryptedPdfFile, TINY_PNG } from "@/test/fixtures/pdf";
import { applyRedactions, RedactError, renderScale, REDACT_SCALE } from "./apply-redactions";
import type { Redaction } from "./redactions";

// Test mock: jsdom has no canvas or PDF.js worker. Rendering returns a tiny PNG,
// and the verification read-back returns whatever text each test sets.
const readBack = vi.hoisted(() => ({ text: new Map<number, string[]>() }));
const renderCalls = vi.hoisted(() => [] as { pageIndex: number; boxes: unknown[] }[]);

vi.mock("@/features/pdf-tools/shared/utils/render-pdf-page", () => ({
  openRasterDocument: () =>
    Promise.resolve({
      pageCount: 0,
      renderPageJpeg: () => Promise.reject(new Error("unused")),
      renderPageRedacted: (pageIndex: number, _scale: number, boxes: unknown[]) => {
        renderCalls.push({ pageIndex, boxes });
        return Promise.resolve({ png: new Blob([TINY_PNG.slice().buffer]), width: 300, height: 400 });
      },
      destroy: () => undefined,
    }),
  openStructureDocument: (file: Blob) =>
    file.arrayBuffer().then(async (bytes) => {
      const doc = await PDFDocument.load(bytes);
      return {
        pageCount: doc.getPageCount(),
        readPage: (pageIndex: number) =>
          Promise.resolve({
            view: [0, 0, 300, 400],
            rotate: 0,
            textItems: (readBack.text.get(pageIndex) ?? []).map((str) => ({ str, transform: [12, 0, 0, 12, 0, 0], width: 10, fontName: "f" })),
            fonts: {},
            fnArray: [],
            argsArray: [],
            ops: {},
          }),
        destroy: () => undefined,
      };
    }),
}));

const SECRET = "SECRET-123";
const KEEP = "KEEP-ME";
/** Helvetica writes WinAnsi codes as a hex string, which is how the text appears in content streams. */
const hex = (text: string) => Array.from(text, (c) => c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")).join("");

/** Three pages: a secret on page 1, text to keep on page 2 (with a link back to page 1), a blank page 3. */
async function fixture() {
  const doc = await PDFDocument.create();
  doc.setTitle(`Report about ${SECRET}`);
  doc.setAuthor("Jane Doe");
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const first = doc.addPage([300, 400]);
  first.drawText(`Account ${SECRET}`, { x: 40, y: 340, size: 14, font });
  const second = doc.addPage([300, 400]);
  second.drawText(KEEP, { x: 40, y: 340, size: 14, font });
  doc.addPage([300, 400]);

  const link = doc.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: [40, 300, 140, 320],
    P: first.ref,
    Dest: [first.ref, PDFName.of("XYZ"), null, null, null],
  });
  second.node.set(PDFName.of("Annots"), doc.context.obj([doc.context.register(link)]));
  return (await doc.save()).slice().buffer;
}

/** Every stream in the file, decoded, as text. */
async function streamText(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes);
  return doc.context
    .enumerateIndirectObjects()
    .map(([, object]) => {
      if (object instanceof PDFRawStream) return new TextDecoder("latin1").decode(decodePDFRawStream(object).decode());
      if (object instanceof PDFContentStream) return new TextDecoder("latin1").decode(object.getContents());
      return "";
    })
    .join("\n");
}

const box = (pageIndex: number): Redaction => ({ kind: "box", id: `b${pageIndex}`, pageIndex, rect: { x: 30, y: 330, width: 200, height: 30 } });
const matchOf = (pageIndex: number, term: string): Redaction => ({
  kind: "match",
  id: `m${pageIndex}`,
  pageIndex,
  rect: { x: 30, y: 330, width: 200, height: 30 },
  term,
  options: { matchCase: false, wholeWord: false },
  text: term,
});

beforeEach(() => {
  readBack.text.clear();
  renderCalls.length = 0;
});

describe("applyRedactions", () => {
  it("replaces redacted pages and leaves no trace of their content", async () => {
    const source = await fixture();
    expect(await streamText(new Uint8Array(source))).toContain(hex(SECRET));

    const output = await applyRedactions(source, [box(0)]);
    const text = await streamText(output.bytes);
    expect(text).not.toContain(hex(SECRET));
    expect(new TextDecoder("latin1").decode(output.bytes)).not.toContain(SECRET);
    expect(text).toContain(hex(KEEP));
    expect(output.flattenedPages).toEqual([0]);
    expect(renderCalls).toEqual([{ pageIndex: 0, boxes: [box(0).rect] }]);
  });

  it("keeps page order and sizes, and drops metadata", async () => {
    const output = await applyRedactions(await fixture(), [box(1)]);
    const doc = await PDFDocument.load(output.bytes);
    expect(doc.getPageCount()).toBe(3);
    expect(doc.getPages().map((page) => page.getSize())).toEqual([
      { width: 300, height: 400 },
      { width: 300, height: 400 },
      { width: 300, height: 400 },
    ]);
    expect(doc.getTitle()).toBeUndefined();
    expect(doc.getAuthor()).toBeUndefined();
    // The flattened page holds only the image.
    const resources = doc.getPage(1).node.Resources();
    const fonts = resources?.lookup(PDFName.of("Font"));
    expect(fonts instanceof PDFDict ? fonts.keys() : []).toEqual([]);
  });

  it("cuts links from kept pages so the original page isn't copied along", async () => {
    const output = await applyRedactions(await fixture(), [box(0)]);
    const doc = await PDFDocument.load(output.bytes);
    const pageObjects = doc.context
      .enumerateIndirectObjects()
      .filter(([, object]) => object instanceof PDFDict && object.get(PDFName.of("Type")) === PDFName.of("Page"));
    expect(pageObjects).toHaveLength(3);
    const annots = doc.getPage(1).node.Annots();
    const link = annots ? doc.context.lookup(annots.get(0), PDFDict) : undefined;
    expect(link?.get(PDFName.of("P"))).toBeUndefined();
    const dest = link?.lookup(PDFName.of("Dest"), PDFArray);
    // The page reference is gone; the rest of the link survives.
    expect(dest?.get(0)).not.toBeInstanceOf(PDFDict);
    expect(link?.lookup(PDFName.of("Rect"), PDFArray).get(0)).toEqual(PDFNumber.of(40));
  });

  it("refuses to finish when searched text is still in the file", async () => {
    readBack.text.set(2, ["Footer: jane doe"]);
    await expect(applyRedactions(await fixture(), [matchOf(0, "Jane Doe")])).rejects.toMatchObject({ code: "leftover", pages: [2] });
  });

  it("refuses to finish when a flattened page still has text", async () => {
    readBack.text.set(0, ["Account"]);
    await expect(applyRedactions(await fixture(), [box(0)])).rejects.toMatchObject({ code: "failed" });
  });

  it("rejects encrypted files", async () => {
    const file = await makeEncryptedPdfFile("locked.pdf");
    await expect(applyRedactions(await file.arrayBuffer(), [box(0)])).rejects.toMatchObject({ code: "encrypted" });
  });

  it("can be cancelled", async () => {
    const controller = new AbortController();
    controller.abort();
    const error = await applyRedactions(await fixture(), [box(0)], { signal: controller.signal }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(RedactError);
    expect(error).toMatchObject({ code: "aborted" });
  });

  it("fails without redactions on real pages", async () => {
    await expect(applyRedactions(await fixture(), [box(7)])).rejects.toMatchObject({ code: "failed" });
  });
});

describe("renderScale", () => {
  it("uses about 200 DPI, lower only for very large pages", () => {
    expect(renderScale(612, 792)).toBe(REDACT_SCALE);
    expect(renderScale(5000, 5000) * 5000 * renderScale(5000, 5000) * 5000).toBeCloseTo(16_000_000, -3);
  });
});
