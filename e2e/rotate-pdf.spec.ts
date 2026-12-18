import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

async function pdf(name: string, pages: number) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([200 + i, 300]);
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) };
}

test("anonymous user rotates pages and downloads the rotated PDF", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });

  await page.goto("/rotate-pdf");
  await expect(page).toHaveTitle(/Rotate PDF/);
  await page.locator('input[type="file"]').setInputFiles([await pdf("scan.pdf", 3)]);
  await expect(page.getByText("3 pages ·")).toBeVisible();
  await expect(page.locator('ol[aria-label="Pages of scan.pdf"] img[src^="blob:"]')).toHaveCount(3);

  await page.getByRole("button", { name: "All right" }).click();
  await page.getByRole("button", { name: "Rotate page 1 right" }).click();
  await page.getByRole("button", { name: "Rotate page 3 left" }).click();
  await page.getByRole("button", { name: "Save rotated PDF" }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download scan-rotated.pdf" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("scan-rotated.pdf");
  const out = await PDFDocument.load(await readFile(await download.path()));
  expect(out.getPages().map((p) => p.getRotation().angle)).toEqual([180, 90, 0]);
  expect(out.getPages().map((p) => p.getWidth())).toEqual([200, 201, 202]);
  expect(uploads).toEqual([]);
});

test("rotate tool is linked from the home tools grid", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/rotate-pdf"]').first()).toBeVisible();
});
