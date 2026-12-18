import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { makeEncryptedPdfFile, makePdf } from "@/test/fixtures/pdf";
import { MergeError, inspectPdf, mergePdfs } from "./merge-pdfs";

const buffer = (bytes: Uint8Array) => bytes.slice().buffer;

describe("inspectPdf", () => {
  it("reports the page count of a readable PDF", async () => {
    await expect(inspectPdf(buffer(await makePdf(3)))).resolves.toEqual({ status: "ready", pageCount: 3 });
  });
  it("detects encrypted PDFs", async () => {
    const file = await makeEncryptedPdfFile("locked.pdf");
    await expect(inspectPdf(await file.arrayBuffer())).resolves.toEqual({ status: "encrypted" });
  });
  it("reports damaged files as unreadable", async () => {
    const junk = new TextEncoder().encode("%PDF-1.7 truncated garbage");
    await expect(inspectPdf(buffer(junk))).resolves.toEqual({ status: "unreadable" });
  });
});

describe("mergePdfs", () => {
  it("produces one PDF with every page, in order", async () => {
    const a = await PDFDocument.create();
    a.addPage([100, 100]);
    const b = await PDFDocument.create();
    b.addPage([200, 200]);
    b.addPage([300, 300]);

    const progress: number[] = [];
    const out = await mergePdfs([buffer(await a.save()), buffer(await b.save())], {
      onProgress: (p) => progress.push(p.pagesDone),
      title: "Pack",
    });

    const merged = await PDFDocument.load(out);
    expect(merged.getPageCount()).toBe(3);
    expect(merged.getPages().map((p) => p.getWidth())).toEqual([100, 200, 300]);
    expect(merged.getTitle()).toBe("Pack");
    expect(progress).toEqual([1, 2, 3]);
  });

  it("copies only the selected pages, in the selected order", async () => {
    // Page widths identify pages: A = 101, 102, 103; B = 201, 202.
    const a = await PDFDocument.create();
    [101, 102, 103].forEach((w) => a.addPage([w, 100]));
    const b = await PDFDocument.create();
    [201, 202].forEach((w) => b.addPage([w, 100]));

    const progress: number[] = [];
    // Exclude A page 2, and put A page 1 last.
    const out = await mergePdfs([buffer(await a.save()), buffer(await b.save())], {
      pages: [
        { source: 0, page: 2 },
        { source: 1, page: 0 },
        { source: 1, page: 1 },
        { source: 0, page: 0 },
      ],
      onProgress: (p) => progress.push(p.pagesTotal),
    });

    const merged = await PDFDocument.load(out);
    expect(merged.getPages().map((p) => p.getWidth())).toEqual([103, 201, 202, 101]);
    expect(progress).toEqual([4, 4, 4, 4]);
  });

  it("rejects a selection that points at a missing page", async () => {
    await expect(mergePdfs([buffer(await makePdf(1))], { pages: [{ source: 0, page: 5 }] })).rejects.toMatchObject({
      code: "unreadable",
    });
  });

  it("names the encrypted file when it fails", async () => {
    const locked = await makeEncryptedPdfFile("locked.pdf");
    const error = await mergePdfs([buffer(await makePdf(1)), await locked.arrayBuffer()]).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(MergeError);
    expect(error).toMatchObject({ code: "encrypted", fileIndex: 1 });
  });

  it("stops when aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(mergePdfs([buffer(await makePdf(1))], { signal: controller.signal })).rejects.toMatchObject({
      code: "aborted",
    });
  });
});
