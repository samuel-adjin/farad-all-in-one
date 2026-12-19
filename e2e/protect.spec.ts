import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

async function pdf(name: string, pages: number) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([300, 400]);
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) };
}

test("anonymous user password-protects a PDF without uploading it", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });

  await page.goto("/protect-pdf");
  await expect(page).toHaveTitle(/protect pdf/i);
  await page.locator('input[type="file"]').first().setInputFiles([await pdf("brief.pdf", 2)]);
  await expect(page.getByText("2 pages ·")).toBeVisible();

  await page.getByLabel("Password", { exact: true }).fill("open-sesame");
  await page.getByLabel("Confirm password", { exact: true }).fill("open-sesame");
  await page.getByRole("button", { name: "Protect PDF" }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download brief-protected.pdf" }).click();
  const bytes = await readFile(await (await downloadPromise).path());
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  expect(doc.isEncrypted).toBe(true);
  expect(doc.getPageCount()).toBe(2);
  expect(uploads).toEqual([]);
});

test("protect tool is linked from the home tools grid", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/protect-pdf"]').first()).toBeVisible();
});
