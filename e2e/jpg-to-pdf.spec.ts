import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

test("anonymous user turns photos into one PDF without uploading", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });

  await page.goto("/jpg-to-pdf");
  await expect(page).toHaveTitle(/JPG to PDF/);

  // Real JPEG and PNG images drawn by the browser itself.
  await page.setViewportSize({ width: 640, height: 480 });
  const jpeg = await page.screenshot({ type: "jpeg", quality: 70 });
  const png = await page.screenshot({ type: "png", clip: { x: 0, y: 0, width: 320, height: 480 } });

  await page.locator('input[type="file"]').setInputFiles([
    { name: "wide.jpg", mimeType: "image/jpeg", buffer: jpeg },
    { name: "tall.png", mimeType: "image/png", buffer: png },
  ]);
  await expect(page.getByText("2 pages")).toBeVisible();
  await page.getByRole("button", { name: "Move tall.png up" }).click();
  await page.getByRole("radio", { name: /Letter/ }).check();
  await page.getByRole("button", { name: "Convert to PDF" }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download tall.pdf" }).click();
  const download = await downloadPromise;
  const out = await PDFDocument.load(await readFile(await download.path()));
  expect(out.getPages().map((p) => [p.getWidth(), p.getHeight()])).toEqual([
    [612, 792],
    [792, 612],
  ]);
  expect(uploads).toEqual([]);
});
