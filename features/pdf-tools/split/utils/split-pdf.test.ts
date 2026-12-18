import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { makeEncryptedPdfFile } from "@/test/fixtures/pdf";
import { SplitError, splitPdf } from "./split-pdf";

/** Page widths 200, 201, … identify which source page ended up where. */
async function numberedPdf(pages: number) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([200 + i, 200]);
  return (await doc.save()).slice().buffer;
}

const widths = async (bytes: Uint8Array) =>
  (await PDFDocument.load(bytes)).getPages().map((page) => page.getWidth());

describe("splitPdf", () => {
  it("builds one document per group with the right pages in order", async () => {
    const progress: number[] = [];
    const parts = await splitPdf(await numberedPdf(6), [[0, 1, 2], [4], [5, 3]], {
      onProgress: (p) => progress.push(p.pagesDone),
    });
    expect(parts).toHaveLength(3);
    expect(await widths(parts[0]!)).toEqual([200, 201, 202]);
    expect(await widths(parts[1]!)).toEqual([204]);
    expect(await widths(parts[2]!)).toEqual([205, 203]);
    expect(progress).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("stops when aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(splitPdf(await numberedPdf(2), [[0]], { signal: controller.signal })).rejects.toMatchObject({
      code: "aborted",
    });
  });

  it("rejects encrypted and unreadable input, and pages out of range", async () => {
    const encrypted = await (await makeEncryptedPdfFile("e.pdf")).arrayBuffer();
    await expect(splitPdf(encrypted, [[0]])).rejects.toMatchObject({ code: "encrypted" });
    await expect(splitPdf(new TextEncoder().encode("nope").buffer, [[0]])).rejects.toBeInstanceOf(SplitError);
    await expect(splitPdf(await numberedPdf(2), [[5]])).rejects.toMatchObject({ code: "unreadable" });
  });
});
