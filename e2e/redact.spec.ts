import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { decodePDFRawStream, PDFDocument, PDFRawStream, StandardFonts } from "pdf-lib";
import { hex } from "./helpers/pdf-content";

const SECRET = "SECRET-123";
const KEEP = "Quarterly revenue grew";

/** Page 1 holds the secret twice; page 2 holds text that must survive. */
async function pdfWithSecret(name: string) {
  const doc = await PDFDocument.create();
  doc.setTitle(`Case ${SECRET}`);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const first = doc.addPage([300, 400]);
  first.drawText(`Account ${SECRET}`, { x: 40, y: 340, size: 14, font });
  first.drawText(`Ref ${SECRET} on file`, { x: 40, y: 300, size: 14, font });
  const second = doc.addPage([300, 400]);
  second.drawText(KEEP, { x: 40, y: 340, size: 14, font });
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) };
}

/** Every stream in the file, decompressed, so hidden copies of the text would show up. */
async function allStreams(bytes: Buffer) {
  const doc = await PDFDocument.load(bytes);
  return doc.context
    .enumerateIndirectObjects()
    .map(([, object]) => (object instanceof PDFRawStream ? Buffer.from(decodePDFRawStream(object).decode()).toString("latin1") : ""))
    .join("\n");
}

function trackUploads(page: Page) {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });
  return uploads;
}

async function download(page: Page, name: string) {
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: `Download ${name}` }).click();
  return readFile(await (await downloadPromise).path());
}

test("anonymous user redacts every match of a search, and the text is gone from the file", async ({ page }) => {
  const uploads = trackUploads(page);
  await page.goto("/redact-pdf");
  await expect(page).toHaveTitle(/redact pdf/i);
  await page.locator('input[type="file"]').first().setInputFiles([await pdfWithSecret("case.pdf")]);
  await expect(page.getByText("2 pages ·")).toBeVisible();

  await page.getByLabel("Word or phrase").fill(SECRET);
  await page.getByRole("button", { name: "Find" }).click();
  await page.getByRole("button", { name: "Redact all 2 matches" }).click();
  await page.getByRole("button", { name: "Redact PDF" }).click();

  await expect(page.getByRole("heading", { name: "Your redacted PDF is ready" })).toBeVisible();
  const bytes = await download(page, "case-redacted.pdf");
  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBe(2);
  expect(doc.getTitle()).toBeUndefined();
  const streams = await allStreams(bytes);
  expect(streams).not.toContain(hex(SECRET));
  expect(bytes.toString("latin1")).not.toContain(SECRET);
  // The page without redactions is copied as it was, text included.
  expect(streams).toContain(hex(KEEP));
  expect(uploads).toEqual([]);
});

test("a box added from the keyboard removes what it covers", async ({ page }) => {
  await page.goto("/redact-pdf");
  await page.locator('input[type="file"]').first().setInputFiles([await pdfWithSecret("case.pdf")]);
  await expect(page.getByText("2 pages ·")).toBeVisible();

  await page.getByRole("button", { name: "Add box" }).click();
  const box = page.getByRole("button", { name: /^Redaction box 1\./ });
  await expect(box).toBeFocused();
  await page.keyboard.press("Shift+ArrowUp");
  await page.getByRole("button", { name: "Redact PDF" }).click();

  await expect(page.getByText(/Page 1 is now an image/)).toBeVisible();
  const bytes = await download(page, "case-redacted.pdf");
  // The whole of page 1 is flattened, so even text outside the box is no longer stored as text.
  expect(await allStreams(bytes)).not.toContain(hex(SECRET));
});

test("redact tool is linked from the home tools grid", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/redact-pdf"]').first()).toBeVisible();
});
