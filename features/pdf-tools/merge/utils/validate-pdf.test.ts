import { describe, expect, it } from "vitest";
import { makeFakePdfFile, makePdfFile } from "@/test/fixtures/pdf";
import { checkPdfFile, hasPdfHeader } from "./validate-pdf";

const enc = (text: string) => new TextEncoder().encode(text);

describe("hasPdfHeader", () => {
  it("accepts a header at the start", () => {
    expect(hasPdfHeader(enc("%PDF-1.7\n..."))).toBe(true);
  });
  it("accepts a header after leading junk within 1024 bytes", () => {
    expect(hasPdfHeader(enc(`${" ".repeat(500)}%PDF-1.4`))).toBe(true);
  });
  it("rejects bytes without a header", () => {
    expect(hasPdfHeader(enc("PK\u0003\u0004 a zip file"))).toBe(false);
    expect(hasPdfHeader(new Uint8Array())).toBe(false);
  });
});

describe("checkPdfFile", () => {
  it("accepts a real PDF under the limit", async () => {
    const file = await makePdfFile("a.pdf", 1);
    await expect(checkPdfFile(file, 1024 * 1024)).resolves.toEqual({ ok: true });
  });
  it("rejects files over the size limit before reading them", async () => {
    const file = await makePdfFile("a.pdf", 1);
    await expect(checkPdfFile(file, 10)).resolves.toEqual({ ok: false, reason: "too-large" });
  });
  it("does not trust the .pdf extension or MIME type", async () => {
    await expect(checkPdfFile(makeFakePdfFile(), 1024)).resolves.toEqual({ ok: false, reason: "not-pdf" });
  });
});
