import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { hex, pageContent } from "./helpers/pdf-content";

async function pdf(name: string, pages: number) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([300, 400]);
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) };
}

test("anonymous user stamps a text watermark and downloads the PDF", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });

  await page.goto("/watermark");
  await expect(page).toHaveTitle(/watermark/i);
  await page.locator('input[type="file"]').first().setInputFiles([await pdf("brief.pdf", 2)]);
  await expect(page.getByText("2 pages ·")).toBeVisible();

  await page.getByLabel("Text", { exact: true }).fill("DRAFT");
  await page.getByRole("radio", { name: "Repeated pattern" }).check();
  await page.getByRole("button", { name: "Add watermark" }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download brief-watermarked.pdf" }).click();
  const download = await downloadPromise;
  const bytes = await readFile(await download.path());
  expect((await PDFDocument.load(bytes)).getPageCount()).toBe(2);
  expect(await pageContent(bytes)).toContain(`<${hex("DRAFT")}> Tj`);
  expect(uploads).toEqual([]);
});

test("watermark tool is linked from the home tools grid", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/watermark"]').first()).toBeVisible();
});
