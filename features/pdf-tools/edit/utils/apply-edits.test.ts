import { inflateSync } from "node:zlib";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, degrees, type PDFPage } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { makeEncryptedPdfFile, makeFakePdfFile, makePdf, makePngFile } from "@/test/fixtures/pdf";
import { applyEdits, EditError, type ImageSource } from "./apply-edits";
import type { Edit } from "./edits";

const rect = { x: 20, y: 20, width: 40, height: 20 };
const images = new Map<string, ImageSource>([["a1", { file: makePngFile(), format: "png", width: 1, height: 1 }]]);

const textEdit: Edit = {
  kind: "text",
  id: "t1",
  pageIndex: 0,
  runId: "p0-t0",
  original: "Old",
  text: "Hi",
  baseline: { x: 20, y: 100 },
  fontSize: 12,
  font: "TimesRomanBold",
  color: "#ff0000",
  cover: { x: 19, y: 97, width: 30, height: 14 },
  coverColor: "#ffffff",
};

/** pdf-lib draws a filled rect as a translation followed by a w×h path. */
const filledRect = (x: number, y: number, w: number, h: number) =>
  new RegExp(`1 0 0 1 ${x} ${y} cm[\\s\\S]*?0 ${h} l\\s+${w} ${h} l\\s+${w} 0 l\\s+h\\s+f`);

/** All of a page's content streams, decompressed and joined. */
function pageContent(page: PDFPage): string {
  const contents = page.node.Contents();
  const refs = contents instanceof PDFArray ? contents.asArray() : contents ? [contents] : [];
  return refs
    .map((ref) => {
      const stream = page.doc.context.lookup(ref);
      if (!(stream instanceof PDFRawStream)) return "";
      const flate = stream.dict.get(PDFName.of("Filter"))?.toString() === "/FlateDecode";
      return Buffer.from(flate ? inflateSync(stream.contents) : stream.contents).toString("latin1");
    })
    .join("\n");
}

/** Distinct objects a page's resources point to (pdf-lib gives each drawing its own name). */
function resourceObjects(page: PDFPage, kind: "Font" | "XObject"): Set<string> {
  const dict = page.node.Resources()?.lookupMaybe(PDFName.of(kind), PDFDict);
  return new Set(dict ? dict.values().map(String) : []);
}

async function bytes(pages: number, rotate = 0) {
  const doc = await PDFDocument.load(await makePdf(pages));
  for (const page of doc.getPages()) page.setRotation(degrees(rotate));
  return (await doc.save()).slice().buffer;
}

describe("applyEdits", () => {
  it("covers replaced text and draws the new text with a standard font", async () => {
    const out = await PDFDocument.load(await applyEdits(await bytes(2), [textEdit], images));
    expect(out.getPageCount()).toBe(2);
    const [first, second] = out.getPages();
    if (!first || !second) throw new Error("pages missing");
    const content = pageContent(first);
    expect(content).toMatch(filledRect(19, 97, 30, 14)); // the cover box
    expect(content).toContain("<4869> Tj"); // "Hi"
    expect(content).toMatch(/1 0 0 rg/); // red text
    expect(resourceObjects(first, "Font").size).toBe(1);
    expect(pageContent(second)).not.toContain("Tj");
  });

  it("adds, replaces and covers images", async () => {
    const edits: Edit[] = [
      { kind: "image-add", id: "n1", pageIndex: 0, assetId: "a1", rect },
      { kind: "image-replace", id: "r1", pageIndex: 0, targetId: "p0-i0", assetId: "a1", rect: { x: 100, y: 100, width: 50, height: 25 }, coverColor: "#eeeeee" },
      { kind: "image-remove", id: "x1", pageIndex: 0, targetId: "p0-i1", rect: { x: 0, y: 150, width: 10, height: 10 }, coverColor: "#ffffff" },
    ];
    const progress: number[] = [];
    const out = await PDFDocument.load(await applyEdits(await bytes(1), edits, images, { onProgress: (p) => progress.push(p.done) }));
    const page = out.getPage(0);
    const content = pageContent(page);
    // The same image is embedded once and drawn twice.
    expect(resourceObjects(page, "XObject").size).toBe(1);
    expect(content.match(/ Do/g)).toHaveLength(2);
    expect(content).toMatch(filledRect(100, 100, 50, 25));
    expect(content).toMatch(filledRect(0, 150, 10, 10));
    // The replacement keeps its square shape inside the 50×25 box.
    expect(content).toMatch(/1 0 0 1 112\.5 100 cm\s+1 0 0 1 0 0 cm\s+25 0 0 25 0 0 cm/);
    expect(progress).toEqual([1, 2, 3]);
  });

  it("turns images to look upright on rotated pages", async () => {
    const out = await PDFDocument.load(
      await applyEdits(await bytes(1, 90), [{ kind: "image-add", id: "n1", pageIndex: 0, assetId: "a1", rect }], images),
    );
    // Rotated 90° about the right-hand corner of the box.
    expect(pageContent(out.getPage(0))).toMatch(/1 0 0 1 60 20 cm\s+[\d.e-]+ 1 -1 [\d.e-]+ 0 0 cm\s+20 0 0 40 0 0 cm/);
  });

  it("explains encrypted, damaged and unsupported input", async () => {
    const locked = await (await makeEncryptedPdfFile("locked.pdf")).arrayBuffer();
    await expect(applyEdits(locked, [textEdit], images)).rejects.toMatchObject({ code: "encrypted" });
    const fake = await makeFakePdfFile().arrayBuffer();
    await expect(applyEdits(fake, [textEdit], images)).rejects.toMatchObject({ code: "unreadable" });
    await expect(applyEdits(await bytes(1), [{ ...textEdit, text: "✓" }], images)).rejects.toMatchObject({
      code: "unsupported-text",
    });
    const missing: Edit = { kind: "image-add", id: "n", pageIndex: 0, assetId: "nope", rect };
    await expect(applyEdits(await bytes(1), [missing], images)).rejects.toMatchObject({ code: "unsupported-image" });
  });

  it("stops when cancelled", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(applyEdits(await bytes(1), [textEdit], images, { signal: controller.signal })).rejects.toBeInstanceOf(EditError);
  });
});

describe("applyEdits with added text", () => {
  const added: Edit = {
    kind: "text-add",
    id: "n1",
    pageIndex: 0,
    text: "Paid in full\nThank you",
    origin: { x: 50, y: 300 },
    fontSize: 10,
    font: "CourierBold",
    color: "#0000ff",
  };
  const hex = (text: string) => Buffer.from(text, "latin1").toString("hex").toUpperCase();

  it("draws each line from the first baseline down, in the chosen font", async () => {
    const out = await PDFDocument.load(await applyEdits(await bytes(1), [added], images));
    const content = pageContent(out.getPage(0));
    expect(content).toContain(`<${hex("Paid in full")}> Tj`);
    expect(content).toContain(`<${hex("Thank you")}> Tj`);
    // First baseline is 0.9 × size below the top; lines are 1.2 × size apart.
    expect(content).toMatch(/1 0 0 1 50 291 Tm/);
    expect(content).toMatch(/12 TL/);
    expect(content).toMatch(/0 0 1 rg/);
    expect(resourceObjects(out.getPage(0), "Font").size).toBe(1);
  });

  it("refuses characters the standard fonts can't draw", async () => {
    await expect(applyEdits(await bytes(1), [{ ...added, text: "✓ done" }], images)).rejects.toMatchObject({
      code: "unsupported-text",
    });
  });
});
