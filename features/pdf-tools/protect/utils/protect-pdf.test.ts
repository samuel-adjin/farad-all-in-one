import { PDFDict, PDFDocument, PDFName, PDFNumber } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { makeEncryptedPdfFile, makePdf } from "@/test/fixtures/pdf";
import { defaultOptions, type ProtectOptions } from "./protect-options";
import { ProtectError, protectPdf } from "./protect-pdf";

const options = (patch: Partial<ProtectOptions> = {}): ProtectOptions => ({
  ...defaultOptions(),
  password: "open-sesame",
  confirm: "open-sesame",
  ...patch,
});

const toBuffer = (bytes: Uint8Array) => bytes.slice().buffer;

async function encryptDict(bytes: Uint8Array) {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  expect(doc.isEncrypted).toBe(true);
  const dict = doc.context.lookup(doc.context.trailerInfo.Encrypt, PDFDict);
  return { doc, dict };
}

/** /P is a signed 32-bit integer; bit 3 is print, bit 4 modify, bit 5 copy. */
const permissionBits = (dict: PDFDict) => dict.lookup(PDFName.of("P"), PDFNumber).asNumber();
const allows = (p: number, bit: number) => (p & (1 << (bit - 1))) !== 0;

describe("protectPdf", () => {
  it("adds an RC4 128-bit security handler and keeps every page", async () => {
    const bytes = await protectPdf(toBuffer(await makePdf(3)), options());
    const { doc, dict } = await encryptDict(bytes);
    expect(dict.lookup(PDFName.of("V"), PDFNumber).asNumber()).toBe(2);
    expect(dict.lookup(PDFName.of("Length"), PDFNumber).asNumber()).toBe(128);
    expect(doc.getPageCount()).toBe(3);
    const p = permissionBits(dict);
    expect([3, 4, 5].every((bit) => allows(p, bit))).toBe(true);
  });

  it("applies permissions only with an owner password", async () => {
    const blocked = { printing: false, copying: false, modifying: true };
    const ignored = await encryptDict(await protectPdf(toBuffer(await makePdf(1)), options({ allow: blocked })));
    expect(allows(permissionBits(ignored.dict), 3)).toBe(true);

    const applied = await encryptDict(
      await protectPdf(toBuffer(await makePdf(1)), options({ allow: blocked, ownerPassword: "boss-key" })),
    );
    const p = permissionBits(applied.dict);
    expect(allows(p, 3)).toBe(false);
    expect(allows(p, 5)).toBe(false);
    expect(allows(p, 4)).toBe(true);
  });

  it("rejects encrypted, damaged and cancelled input", async () => {
    const locked = await makeEncryptedPdfFile("locked.pdf");
    await expect(protectPdf(await locked.arrayBuffer(), options())).rejects.toMatchObject({ code: "encrypted" });
    await expect(protectPdf(new TextEncoder().encode("not a pdf").buffer, options())).rejects.toMatchObject({
      code: "unreadable",
    });
    const controller = new AbortController();
    controller.abort();
    await expect(protectPdf(toBuffer(await makePdf(1)), options(), { signal: controller.signal })).rejects.toBeInstanceOf(
      ProtectError,
    );
  });
});
