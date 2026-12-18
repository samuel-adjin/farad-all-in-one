import { inflateSync } from "node:zlib";
import { PDFArray, PDFDocument, PDFName, PDFRawStream, degrees } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { TINY_PNG, makeEncryptedPdfFile } from "@/test/fixtures/pdf";
import { addWatermark, originForCenter } from "./add-watermark";
import { defaultOptions, type WatermarkOptions } from "./watermark";

async function pdf(pages: number, rotation = 0) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([300, 400]).setRotation(degrees(rotation));
  return (await doc.save({ useObjectStreams: false })).slice().buffer;
}

const opts = (patch: Partial<WatermarkOptions> = {}): WatermarkOptions => ({ ...defaultOptions(3), ...patch });

/** Raw page content per page; pdf-lib writes text as hex strings. */
async function contents(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes);
  return doc.getPages().map((page) => {
    const raw = page.node.Contents();
    const refs = raw instanceof PDFArray ? raw.asArray() : raw ? [raw] : [];
    return refs
      .map((ref) => {
        const stream = doc.context.lookup(ref);
        if (!(stream instanceof PDFRawStream)) return "";
        const flate = stream.dict.get(PDFName.of("Filter"))?.toString() === "/FlateDecode";
        return Buffer.from(flate ? inflateSync(stream.contents) : stream.contents).toString("latin1");
      })
      .join("\n");
  });
}
const hex = (text: string) => `<${Buffer.from(text, "latin1").toString("hex").toUpperCase()}>`;
const count = (haystack: string, needle: string) => haystack.split(needle).length - 1;

describe("addWatermark", () => {
  it("stamps text on the pages in range with transparency and keeps the page count", async () => {
    const progress: number[] = [];
    const out = await addWatermark(await pdf(3), opts({ text: "DRAFT", firstPage: 2, lastPage: 3 }), {
      onProgress: (p) => progress.push(p.pagesDone),
    });
    const pages = await contents(out);
    expect(pages).toHaveLength(3);
    expect(pages[0]).not.toContain("Tj");
    expect(pages[1]).toContain(`${hex("DRAFT")} Tj`);
    expect(pages[2]).toContain(`${hex("DRAFT")} Tj`);
    // Opacity is applied through an ExtGState.
    expect(pages[1]).toMatch(/\/GS-?\d+ gs/);
    expect(progress).toEqual([1, 2]);
  });

  it("repeats the stamp across the page in tiled layout", async () => {
    const [centred] = await contents(await addWatermark(await pdf(1), opts({ text: "X", fontSize: 24, lastPage: 1 })));
    const [tiled] = await contents(
      await addWatermark(await pdf(1), opts({ text: "X", fontSize: 24, lastPage: 1, layout: "tiled" })),
    );
    expect(count(centred, " Tj")).toBe(1);
    expect(count(tiled, " Tj")).toBeGreaterThan(4);
  });

  it("draws a logo image", async () => {
    const out = await addWatermark(await pdf(1), opts({ kind: "logo", lastPage: 1 }), {
      logo: { bytes: TINY_PNG.slice().buffer, format: "png" },
    });
    const [page] = await contents(out);
    expect(page).toMatch(/\/Image-?\d+ Do/);
  });

  it("rejects a broken logo, aborts on request and rejects encrypted input", async () => {
    await expect(
      addWatermark(await pdf(1), opts({ kind: "logo", lastPage: 1 }), { logo: { bytes: new ArrayBuffer(8), format: "png" } }),
    ).rejects.toMatchObject({ code: "bad-image" });

    const controller = new AbortController();
    controller.abort();
    await expect(addWatermark(await pdf(1), opts(), { signal: controller.signal })).rejects.toMatchObject({ code: "aborted" });

    const encrypted = await (await makeEncryptedPdfFile("e.pdf")).arrayBuffer();
    await expect(addWatermark(encrypted, opts())).rejects.toMatchObject({ code: "encrypted" });
  });
});

describe("originForCenter", () => {
  it("offsets by half the size when not rotated", () => {
    expect(originForCenter(150, 200, 100, 20, 0)).toEqual({ x: 100, y: 190 });
  });

  it("keeps a quarter-turned item centred", () => {
    const { x, y } = originForCenter(150, 200, 100, 20, 90);
    // Turned 90°, the item runs upward from its origin, so the origin sits below and right of centre.
    expect(x).toBeCloseTo(160);
    expect(y).toBeCloseTo(150);
  });
});
