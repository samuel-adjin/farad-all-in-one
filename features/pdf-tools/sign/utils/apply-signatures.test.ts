import { inflateSync } from "node:zlib";
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, degrees, type PDFPage } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { makeEncryptedPdfFile, makeFakePdfFile, makePdf, makePngFile } from "@/test/fixtures/pdf";
import { applySignatures, SignError, type SignatureImage } from "./apply-signatures";
import type { Placement } from "./placements";

const images = new Map<string, SignatureImage>([["a1", { file: makePngFile(), format: "png" }]]);
const signature: Placement = { kind: "signature", id: "p1", pageIndex: 1, assetId: "a1", rect: { x: 20, y: 30, width: 60, height: 20 } };
const date: Placement = { kind: "text", id: "p2", pageIndex: 1, text: "Dec 19, 2026", rect: { x: 20, y: 10, width: 80, height: 12 } };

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

const xObjects = (page: PDFPage) => page.node.Resources()?.lookupMaybe(PDFName.of("XObject"), PDFDict)?.keys().length ?? 0;

async function bytes(pages: number, rotate = 0) {
  const doc = await PDFDocument.load(await makePdf(pages));
  for (const page of doc.getPages()) page.setRotation(degrees(rotate));
  return (await doc.save()).slice().buffer;
}

describe("applySignatures", () => {
  it("draws the signature image and the date on the chosen page only", async () => {
    const out = await PDFDocument.load(await applySignatures(await bytes(2), [signature, date], images));
    expect(out.getPageCount()).toBe(2);
    const [first, second] = out.getPages();
    if (!first || !second) throw new Error("pages missing");
    expect(xObjects(first)).toBe(0);
    expect(xObjects(second)).toBe(1);
    const content = pageContent(second);
    expect(content).toMatch(/1 0 0 1 20 30 cm[\s\S]*?60 0 0 20 0 0 cm/);
    expect(content).toContain(Buffer.from("Dec 19, 2026", "latin1").toString("hex").toUpperCase());
    // The date's baseline sits a fifth of its size above the box.
    expect(content).toMatch(/1 0 0 1 20 12\.4 Tm/);
  });

  it("embeds a signature used several times only once", async () => {
    const again: Placement = { ...signature, id: "p3", pageIndex: 0 };
    const out = await PDFDocument.load(await applySignatures(await bytes(2), [signature, again], images));
    const refs = out.getPages().map((page) => page.node.Resources()?.lookupMaybe(PDFName.of("XObject"), PDFDict)?.values()[0]?.toString());
    expect(refs[0]).toBeDefined();
    expect(refs[0]).toBe(refs[1]);
  });

  it("keeps the signature upright on a rotated page", async () => {
    const onFirst: Placement = { ...signature, pageIndex: 0 };
    const out = await PDFDocument.load(await applySignatures(await bytes(1, 90), [onFirst], images));
    const page = out.getPage(0);
    // Rotated 90° about (x + width, y): cos 90 ≈ 0, sin 90 = 1.
    expect(pageContent(page)).toMatch(/1 0 0 1 80 30 cm\s+\S+ 1 -1 \S+ 0 0 cm[\s\S]*20 0 0 60 0 0 cm/);
  });

  it("reports progress and stops when cancelled", async () => {
    const seen: number[] = [];
    await applySignatures(await bytes(2), [signature, date], images, { onProgress: ({ done }) => seen.push(done) });
    expect(seen).toEqual([1, 2]);

    const controller = new AbortController();
    controller.abort();
    await expect(applySignatures(await bytes(2), [signature], images, { signal: controller.signal })).rejects.toMatchObject({ code: "aborted" });
  });

  it("rejects bad input with a clear code", async () => {
    const broken = new Map<string, SignatureImage>([["a1", { file: new Blob(["not png"]), format: "png" }]]);
    await expect(applySignatures(await bytes(2), [signature], broken)).rejects.toMatchObject({ code: "unsupported-image" });
    await expect(applySignatures(await bytes(2), [{ ...date, text: "名前" }], images)).rejects.toMatchObject({ code: "unsupported-text" });
    await expect(applySignatures(await (await makeEncryptedPdfFile("x.pdf")).arrayBuffer(), [signature], images)).rejects.toBeInstanceOf(SignError);
    await expect(applySignatures(await makeFakePdfFile().arrayBuffer(), [signature], images)).rejects.toMatchObject({ code: "unreadable" });
    await expect(applySignatures(await bytes(1), [signature], images)).rejects.toMatchObject({ code: "unreadable" });
  });
});
