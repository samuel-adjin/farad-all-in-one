import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { encryptPDF } from "@pdfsmaller/pdf-encrypt-lite";
import { PDFDocument } from "pdf-lib";

async function lockedPdf(name: string, pages: number) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([300, 400]);
  const bytes = await encryptPDF(await doc.save({ useObjectStreams: false }), "open-sesame", "boss-key");
  return { name, mimeType: "application/pdf", buffer: Buffer.from(bytes) };
}

test("anonymous user removes a known password without uploading the file", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });

  await page.goto("/unlock-pdf");
  await expect(page).toHaveTitle(/unlock pdf/i);
  await page.locator('input[type="file"]').first().setInputFiles([await lockedPdf("brief.pdf", 2)]);
  await expect(page.getByText("Password-protected ·")).toBeVisible();

  await page.getByLabel("Password", { exact: true }).fill("wrong");
  await page.getByRole("button", { name: "Unlock PDF" }).click();
  await expect(page.getByText("That password is incorrect. Check it and try again.")).toBeVisible();

  await page.getByLabel("Password", { exact: true }).fill("open-sesame");
  await page.getByRole("button", { name: "Unlock PDF" }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download brief-unlocked.pdf" }).click();
  const bytes = await readFile(await (await downloadPromise).path());
  const doc = await PDFDocument.load(bytes);
  expect(doc.isEncrypted).toBe(false);
  expect(doc.getPageCount()).toBe(2);
  expect(uploads).toEqual([]);
});

test("unlock tool is linked from the home tools grid", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/unlock-pdf"]').first()).toBeVisible();
});
