import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { FIXTURE_TEXT, FIXTURE_TITLE, makeAesPdf, makeRc4Pdf } from "@/test/fixtures/encrypted-pdf";
import { makePdf } from "@/test/fixtures/pdf";
import { opensWithoutPassword, unlockPdf } from "./unlock-pdf";

const toBuffer = (bytes: Uint8Array) => bytes.slice().buffer;
const passwords = { user: "open-sesame", owner: "boss-key" };

/** Reads the first page's text with pdf.js, an independent PDF reader. */
async function pdfjsText(bytes: Uint8Array, password?: string) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: bytes.slice(), password }).promise;
  const content = await (await doc.getPage(1)).getTextContent();
  const text = content.items.map((item) => ("str" in item ? item.str : "")).join("");
  return { text, pages: doc.numPages };
}

async function expectUnlocked(bytes: Uint8Array, pages: number) {
  const doc = await PDFDocument.load(bytes);
  expect(doc.isEncrypted).toBe(false);
  expect(doc.getPageCount()).toBe(pages);
  expect(doc.getTitle()).toBe(FIXTURE_TITLE);
  expect(await pdfjsText(bytes)).toEqual({ text: FIXTURE_TEXT, pages });
}

/** Each fixture is built once: AES-256 key checks are deliberately slow. */
const once = (build: () => Promise<Uint8Array>) => {
  let bytes: Promise<Uint8Array> | undefined;
  return () => (bytes ??= build());
};

const fixtures = [
  ["RC4 128-bit", once(() => makeRc4Pdf(passwords))],
  ["AES-128", once(() => makeAesPdf(4, passwords))],
  ["AES-256", once(() => makeAesPdf(6, passwords))],
] as const;

describe.each(fixtures)("unlockPdf with %s", { timeout: 30_000 }, (_name, make) => {
  it("is a valid fixture that pdf.js opens with the password", async () => {
    expect(await pdfjsText(await make(), passwords.user)).toEqual({ text: FIXTURE_TEXT, pages: 2 });
  });

  it("removes the password with the open password", async () => {
    const result = await unlockPdf(toBuffer(await make()), passwords.user);
    expect(result).toMatchObject({ pageCount: 2, hadOpenPassword: true });
    await expectUnlocked(result.bytes, 2);
  });

  it("removes the password with the owner password", async () => {
    const result = await unlockPdf(toBuffer(await make()), passwords.owner);
    await expectUnlocked(result.bytes, 2);
  });

  it("rejects a wrong password", async () => {
    await expect(unlockPdf(toBuffer(await make()), "guess")).rejects.toMatchObject({ code: "wrong-password" });
  });
});

describe("unlockPdf", () => {
  it("lifts restrictions from a file that opens without a password", async () => {
    const bytes = await makeRc4Pdf({ user: "", owner: "boss-key" });
    expect(await opensWithoutPassword(toBuffer(bytes))).toBe(true);
    const result = await unlockPdf(toBuffer(bytes), "");
    expect(result.hadOpenPassword).toBe(false);
    await expectUnlocked(result.bytes, 2);
  });

  it("reports that a password-protected file needs one", { timeout: 30_000 }, async () => {
    expect(await opensWithoutPassword(toBuffer(await makeAesPdf(6, passwords)))).toBe(false);
  });

  it("refuses a PDF without a password", async () => {
    await expect(unlockPdf(toBuffer(await makePdf(1)), "x")).rejects.toMatchObject({ code: "not-encrypted" });
  });

  it("refuses a file that isn't a PDF", async () => {
    await expect(unlockPdf(toBuffer(new TextEncoder().encode("hello")), "x")).rejects.toMatchObject({ code: "unreadable" });
  });

  it.each([4, 6] as const)("unpacks encrypted object streams (R%i)", { timeout: 30_000 }, async (revision) => {
    const bytes = await makeAesPdf(revision, passwords, 3, { objectStreams: true });
    expect(new TextDecoder("latin1").decode(bytes)).toContain("/ObjStm");
    const result = await unlockPdf(toBuffer(bytes), passwords.user);
    await expectUnlocked(result.bytes, 3);
  });

  it("stops when cancelled", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(unlockPdf(toBuffer(await makeRc4Pdf(passwords)), passwords.user, { signal: controller.signal })).rejects.toMatchObject({
      code: "aborted",
    });
  });
});
