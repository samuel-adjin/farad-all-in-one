import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { makeEncryptedPdfFile, makePdf } from "@/test/fixtures/pdf";
import { CompressError, compressPdf } from "./compress-pdf";

const buffer = (bytes: Uint8Array) => bytes.slice().buffer;

describe("compressPdf (basic)", () => {
  it("produces a valid PDF with the same pages", async () => {
    const source = await PDFDocument.create();
    for (let i = 0; i < 4; i++) source.addPage([200 + i, 300]);
    const original = await source.save({ useObjectStreams: false });

    const progress: number[] = [];
    const output = await compressPdf(buffer(original), "basic", { onProgress: (p) => progress.push(p.pagesDone) });
    const doc = await PDFDocument.load(output);
    expect(doc.getPages().map((p) => p.getWidth())).toEqual([200, 201, 202, 203]);
    expect(output.byteLength).toBeLessThan(original.byteLength);
    expect(progress).toEqual([4]);
  });

  it("rejects damaged and password-protected files", async () => {
    await expect(compressPdf(new TextEncoder().encode("nope").buffer, "basic")).rejects.toEqual(
      new CompressError("unreadable"),
    );
    const locked = await makeEncryptedPdfFile("locked.pdf");
    await expect(compressPdf(await locked.arrayBuffer(), "strong")).rejects.toMatchObject({ code: "encrypted" });
  });

  it("stops when cancelled", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(compressPdf(buffer(await makePdf(2)), "basic", { signal: controller.signal })).rejects.toMatchObject({
      code: "aborted",
    });
  });
});
