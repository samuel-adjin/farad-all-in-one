import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDocument, rgb } from "pdf-lib";

async function pdf(name: string, pages: number) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) {
    const page = doc.addPage([300, 200]);
    page.drawRectangle({ x: 20, y: 20, width: 100, height: 60, color: rgb(0.2, 0.4, 0.8) });
  }
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) };
}

test("anonymous user converts every PDF page to a JPG without uploading", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });

  await page.goto("/pdf-to-jpg");
  await expect(page).toHaveTitle(/PDF to JPG/);
  await page.locator('input[type="file"]').setInputFiles([await pdf("report.pdf", 2)]);
  await expect(page.getByText("2 pages ·")).toBeVisible();
  await page.getByRole("button", { name: "Convert to JPG" }).click();
  await expect(page.getByRole("heading", { name: "Your 2 images are ready" })).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download report-page-2.jpg" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("report-page-2.jpg");
  const bytes = await readFile(await download.path());
  // JPEG magic bytes, and a 300 × 200 pt page at 150 DPI is 625 px wide.
  expect([...bytes.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
  const size = await page.evaluate(async (data) => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(data)], { type: "image/jpeg" }));
    return [bitmap.width, bitmap.height];
  }, [...bytes]);
  expect(size).toEqual([625, 417]);
  expect(uploads).toEqual([]);
});

test("convert tools are linked from the home tools grid", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/pdf-to-jpg"]').first()).toBeVisible();
  await expect(page.locator('a[href="/jpg-to-pdf"]').first()).toBeVisible();
  await expect(page.locator('a[href="/word-to-pdf"]')).toHaveCount(0);
});
