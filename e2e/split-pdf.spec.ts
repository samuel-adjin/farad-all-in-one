import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

async function pdf(name: string, pages: number) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([200 + i, 200]);
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) };
}

test("anonymous user splits a PDF by ranges and downloads each part", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });

  await page.goto("/split-pdf");
  await expect(page).toHaveTitle(/Split PDF/);
  await page.locator('input[type="file"]').setInputFiles([await pdf("report.pdf", 5)]);
  await expect(page.getByText("5 pages ·")).toBeVisible();

  await page.getByLabel("Pages to extract").fill("2-3, 5");
  await page.getByRole("button", { name: "Split into 2 files" }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download report-pages-2-3.pdf" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("report-pages-2-3.pdf");
  const part = await PDFDocument.load(await readFile(await download.path()));
  expect(part.getPages().map((p) => p.getWidth())).toEqual([201, 202]);

  await expect(page.getByRole("link", { name: "Download report-page-5.pdf" })).toBeVisible();
  expect(uploads).toEqual([]);
});

test("user picks pages from rendered previews", async ({ page }) => {
  await page.goto("/split-pdf");
  await page.locator('input[type="file"]').setInputFiles([await pdf("a.pdf", 4)]);
  await page.getByRole("radio", { name: /Pick pages/ }).check();
  await expect(page.locator('ol[aria-label="Pages of a.pdf"] img[src^="blob:"]')).toHaveCount(4);

  await page.getByRole("checkbox", { name: "Select page 4" }).check();
  await page.getByRole("checkbox", { name: "Select page 1" }).check();
  await page.getByRole("button", { name: "Extract 2 pages" }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download a-2-pages.pdf" }).click();
  const part = await PDFDocument.load(await readFile(await (await downloadPromise).path()));
  expect(part.getPages().map((p) => p.getWidth())).toEqual([200, 203]);
});
