import { PDFDocument, degrees } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { makeEncryptedPdfFile } from "@/test/fixtures/pdf";
import { addPageNumbers, toPageSpace } from "./add-page-numbers";
import { defaultOptions, type NumberingOptions } from "./numbering";

async function pdf(pages: number, rotation = 0) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([300, 400]).setRotation(degrees(rotation));
  return (await doc.save({ useObjectStreams: false })).slice().buffer;
}

const opts = (patch: Partial<NumberingOptions> = {}): NumberingOptions => ({ ...defaultOptions(3), ...patch });

/** Raw page content per page; pdf-lib writes text as hex strings. */
async function contents(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes);
  const { inflateSync } = await import("node:zlib");
  const { PDFArray, PDFRawStream, PDFName } = await import("pdf-lib");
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

describe("addPageNumbers", () => {
  it("stamps Bates labels on the pages in range and keeps the page count", async () => {
    const progress: number[] = [];
    const out = await addPageNumbers(
      await pdf(3),
      opts({ mode: "bates", prefix: "ACME", digits: 4, firstPage: 2, lastPage: 3 }),
      { onProgress: (p) => progress.push(p.pagesDone) },
    );
    const pages = await contents(out);
    expect(pages).toHaveLength(3);
    expect(pages[0]).not.toContain("Tj");
    expect(pages[1]).toContain(`${hex("ACME0001")} Tj`);
    expect(pages[2]).toContain(`${hex("ACME0002")} Tj`);
    expect(progress).toEqual([1, 2]);
  });

  it("writes upright text on rotated pages", async () => {
    const [page] = await contents(await addPageNumbers(await pdf(1, 90), opts({ format: "page-n-of-total", lastPage: 1 })));
    expect(page).toContain(`${hex("Page 1 of 1")} Tj`);
    // A 90° text matrix (cos ≈ 0, sin 1), centred along the displayed bottom edge.
    expect(page).toMatch(/^[\d.e-]+ 1 -1 [\d.e-]+ 264 [\d.]+ Tm$/m);
  });

  it("stops when aborted and rejects encrypted input", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(addPageNumbers(await pdf(1), opts(), { signal: controller.signal })).rejects.toMatchObject({ code: "aborted" });
    const encrypted = await (await makeEncryptedPdfFile("e.pdf")).arrayBuffer();
    await expect(addPageNumbers(encrypted, opts())).rejects.toMatchObject({ code: "encrypted" });
  });
});

describe("toPageSpace", () => {
  const box = { x: 0, y: 0, width: 300, height: 400 };
  it("maps the displayed bottom-left corner for each rotation", () => {
    expect(toPageSpace(box, 0, 10, 20)).toEqual({ x: 10, y: 20 });
    expect(toPageSpace(box, 90, 10, 20)).toEqual({ x: 280, y: 10 });
    expect(toPageSpace(box, 180, 10, 20)).toEqual({ x: 290, y: 380 });
    expect(toPageSpace(box, 270, 10, 20)).toEqual({ x: 20, y: 390 });
  });
});
