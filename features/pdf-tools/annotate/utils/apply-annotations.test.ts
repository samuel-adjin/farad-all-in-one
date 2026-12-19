import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFRef, PDFString } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { makeEncryptedPdfFile, makeFakePdfFile, makePdf } from "@/test/fixtures/pdf";
import type { Annotation } from "./annotations";
import { AnnotateError, applyAnnotations } from "./apply-annotations";

const highlight: Annotation = {
  kind: "highlight",
  id: "h1",
  pageIndex: 0,
  quads: [{ x: 10, y: 100, width: 50, height: 14 }],
  text: "Total due",
  color: "#ffd400",
};
const note: Annotation = { kind: "note", id: "c1", pageIndex: 1, point: { x: 40, y: 200 }, text: "Check — café", color: "#ffd400" };
const ink: Annotation = {
  kind: "ink",
  id: "d1",
  pageIndex: 0,
  strokes: [[{ x: 10, y: 10 }, { x: 30, y: 20 }]],
  color: "#e5322d",
  width: 2,
};

const arrayBuffer = (bytes: Uint8Array) => bytes.slice().buffer;

/** The page's annotation dictionaries. */
function annots(doc: PDFDocument, pageIndex: number): PDFDict[] {
  const array = doc.getPage(pageIndex).node.Annots();
  if (!array) return [];
  return array.asArray().map((ref) => doc.context.lookup(ref, PDFDict));
}

const subtype = (dict: PDFDict) => dict.get(PDFName.of("Subtype"))?.toString();
const numbers = (dict: PDFDict, key: string) =>
  dict.lookup(PDFName.of(key), PDFArray).asArray().map((value) => (value as PDFNumber).asNumber());

describe("applyAnnotations", () => {
  it("writes a highlight with quad points, its text and an appearance", async () => {
    const out = await PDFDocument.load(await applyAnnotations(arrayBuffer(await makePdf(1)), [highlight]));
    const [dict] = annots(out, 0);
    expect(subtype(dict)).toBe("/Highlight");
    expect(numbers(dict, "QuadPoints")).toEqual([10, 114, 60, 114, 10, 100, 60, 100]);
    expect(numbers(dict, "Rect")).toEqual([10, 100, 60, 114]);
    expect(dict.lookup(PDFName.of("Contents"), PDFHexString).decodeText()).toBe("Total due");
    expect(dict.lookup(PDFName.of("AP"), PDFDict).get(PDFName.of("N"))).toBeInstanceOf(PDFRef);
  });

  it("writes a comment as a sticky note linked to a popup", async () => {
    const out = await PDFDocument.load(await applyAnnotations(arrayBuffer(await makePdf(2)), [note]));
    expect(annots(out, 0)).toEqual([]);
    const [text, popup] = annots(out, 1);
    expect(subtype(text)).toBe("/Text");
    expect(subtype(popup)).toBe("/Popup");
    expect(text.lookup(PDFName.of("Contents"), PDFHexString).decodeText()).toBe("Check — café");
    expect(numbers(text, "Rect")).toEqual([40, 180, 60, 200]);
    expect(text.lookup(PDFName.of("Popup"), PDFDict)).toBe(popup);
    expect(popup.lookup(PDFName.of("Parent"), PDFDict)).toBe(text);
  });

  it("writes a drawing as an ink annotation", async () => {
    const out = await PDFDocument.load(await applyAnnotations(arrayBuffer(await makePdf(1)), [ink]));
    const [dict] = annots(out, 0);
    expect(subtype(dict)).toBe("/Ink");
    const [stroke] = dict.lookup(PDFName.of("InkList"), PDFArray).asArray();
    expect((stroke as PDFArray).asArray().map((v) => (v as PDFNumber).asNumber())).toEqual([10, 10, 30, 20]);
    expect(numbers(dict, "C")).toEqual([0.898, 0.196, 0.176]);
  });

  it("keeps annotations already in the file and stamps a modified date", async () => {
    const source = await PDFDocument.load(await makePdf(1));
    const existing = source.context.register(source.context.obj({ Type: "Annot", Subtype: "Square", Rect: [0, 0, 5, 5] }));
    source.getPage(0).node.addAnnot(existing);
    const now = new Date(Date.UTC(2026, 0, 2, 3, 4, 5));
    const out = await PDFDocument.load(await applyAnnotations(arrayBuffer(await source.save()), [highlight], { now }));
    const [kept, added] = annots(out, 0);
    expect(subtype(kept)).toBe("/Square");
    expect(added.lookup(PDFName.of("M"), PDFString).decodeDate().getTime()).toBe(now.getTime());
  });

  it("reports progress for each annotation", async () => {
    const steps: number[] = [];
    await applyAnnotations(arrayBuffer(await makePdf(2)), [highlight, note, ink], { onProgress: ({ done }) => steps.push(done) });
    expect(steps).toEqual([1, 2, 3]);
  });

  it("stops when cancelled", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(applyAnnotations(arrayBuffer(await makePdf(1)), [highlight], { signal: controller.signal })).rejects.toMatchObject({
      code: "aborted",
    });
  });

  it("rejects damaged, encrypted and too-short files", async () => {
    const fake = await makeFakePdfFile().arrayBuffer();
    await expect(applyAnnotations(fake, [highlight])).rejects.toBeInstanceOf(AnnotateError);
    const locked = await (await makeEncryptedPdfFile("locked.pdf")).arrayBuffer();
    await expect(applyAnnotations(locked, [highlight])).rejects.toMatchObject({ code: "encrypted" });
    await expect(applyAnnotations(arrayBuffer(await makePdf(1)), [note])).rejects.toMatchObject({ code: "unreadable" });
  });
});
