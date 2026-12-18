import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { makeEncryptedPdfFile } from "@/test/fixtures/pdf";
import { ReorderError, reorderPdf } from "./reorder-pdf";

/** Each page gets a unique width so output order can be checked. */
async function pdf(pages: number) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([200 + i, 300]);
  return (await doc.save()).slice().buffer;
}

const widths = async (bytes: Uint8Array) => (await PDFDocument.load(bytes)).getPages().map((p) => p.getWidth());

describe("reorderPdf", () => {
  it("writes pages in the requested order and reports progress", async () => {
    const progress: number[] = [];
    const out = await reorderPdf(await pdf(3), [2, 0, 1], { onProgress: (p) => progress.push(p.pagesDone) });
    expect(await widths(out)).toEqual([202, 200, 201]);
    expect(progress).toEqual([1, 2, 3]);
  });

  it("stops when aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(reorderPdf(await pdf(2), [1, 0], { signal: controller.signal })).rejects.toMatchObject({
      code: "aborted",
    });
  });

  it("rejects orders that drop, duplicate or invent pages", async () => {
    const source = await pdf(3);
    await expect(reorderPdf(source, [0, 1])).rejects.toMatchObject({ code: "unreadable" });
    await expect(reorderPdf(source, [0, 0, 1])).rejects.toMatchObject({ code: "unreadable" });
    await expect(reorderPdf(source, [0, 1, 5])).rejects.toMatchObject({ code: "unreadable" });
  });

  it("rejects encrypted and unreadable input", async () => {
    const encrypted = await (await makeEncryptedPdfFile("e.pdf")).arrayBuffer();
    await expect(reorderPdf(encrypted, [0])).rejects.toMatchObject({ code: "encrypted" });
    await expect(reorderPdf(new TextEncoder().encode("nope").buffer, [0])).rejects.toBeInstanceOf(ReorderError);
  });
});
