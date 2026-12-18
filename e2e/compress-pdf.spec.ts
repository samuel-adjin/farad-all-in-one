import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDocument, rgb } from "pdf-lib";

/** Pages covered in thousands of tiny vector shapes, which images can represent far more cheaply. */
async function busyPdf(name: string, pages: number) {
  const doc = await PDFDocument.create();
  let seed = 1;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < pages; i++) {
    const page = doc.addPage([300 + i, 400]);
    for (let n = 0; n < 4000; n++) {
      page.drawRectangle({
        x: random() * 300,
        y: random() * 400,
        width: 1 + random() * 3,
        height: 1 + random() * 3,
        color: rgb(random(), random(), random()),
      });
    }
  }
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await doc.save({ useObjectStreams: false })) };
}

test("anonymous user compresses a PDF on Strong without uploading it", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });

  await page.goto("/compress-pdf");
  await expect(page).toHaveTitle(/Compress PDF/);
  const file = await busyPdf("scan.pdf", 2);
  await page.locator('input[type="file"]').setInputFiles([file]);
  await expect(page.getByText("2 pages ·")).toBeVisible();
  await expect(page.getByRole("radio", { name: /Strong/ })).toBeChecked();
  await expect(page.getByText(/text can’t be selected/)).toBeVisible();

  await page.getByRole("button", { name: "Compress PDF" }).click();
  await expect(page.getByRole("heading", { name: /% smaller/ })).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download scan-compressed.pdf" }).click();
  const bytes = await readFile(await (await downloadPromise).path());
  expect(bytes.byteLength).toBeLessThan(file.buffer.byteLength);
  const output = await PDFDocument.load(bytes);
  expect(output.getPages().map((p) => Math.round(p.getWidth()))).toEqual([300, 301]);
  expect(uploads).toEqual([]);
});

test("Basic keeps the original when it cannot be made smaller", async ({ page }) => {
  const doc = await PDFDocument.create();
  doc.addPage([200, 200]);
  const buffer = Buffer.from(await doc.save());

  await page.goto("/compress-pdf");
  await page.locator('input[type="file"]').setInputFiles([{ name: "tiny.pdf", mimeType: "application/pdf", buffer }]);
  await page.getByRole("radio", { name: /Basic/ }).check();
  await page.getByRole("button", { name: "Compress PDF" }).click();
  await expect(page.getByRole("heading", { name: "This PDF is already compact" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Download tiny.pdf" })).toBeVisible();

  await page.getByRole("button", { name: "Try another level" }).click();
  await expect(page.getByRole("radio", { name: /Basic/ })).toBeChecked();
});

test("user can cancel a running compression", async ({ page }) => {
  await page.goto("/compress-pdf");
  await page.locator('input[type="file"]').setInputFiles([await busyPdf("long.pdf", 30)]);
  await expect(page.getByText("30 pages ·")).toBeVisible();
  await page.getByRole("button", { name: "Compress PDF" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("status")).toHaveText("Compression cancelled.");
  await expect(page.getByRole("button", { name: "Compress PDF" })).toBeVisible();
});

test("non-PDF files are rejected", async ({ page }) => {
  await page.goto("/compress-pdf");
  await page
    .locator('input[type="file"]')
    .setInputFiles([{ name: "notes.pdf", mimeType: "application/pdf", buffer: Buffer.from("not a pdf") }]);
  await expect(page.getByRole("alert").filter({ hasText: "notes.pdf" })).toContainText("isn’t a PDF");
});
