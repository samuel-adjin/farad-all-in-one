import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

async function pdf(name: string, pages: number) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([200 + i, 300]);
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) };
}

test("anonymous user reorders pages and downloads the reordered PDF", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });

  await page.goto("/reorder-pdf");
  await expect(page).toHaveTitle(/Reorder PDF/);
  await page.locator('input[type="file"]').setInputFiles([await pdf("doc.pdf", 3)]);
  await expect(page.getByText("3 pages ·")).toBeVisible();
  await expect(page.locator('ol[aria-label="Pages of doc.pdf, in output order"] img[src^="blob:"]')).toHaveCount(3);

  // Keyboard: page 1 to the end. Button: page 3 to the front.
  await page.getByRole("button", { name: "Move page 1, position 1 of 3" }).focus();
  await page.keyboard.press("End");
  await page.getByRole("button", { name: "Move page 3 earlier" }).click();
  await page.getByRole("button", { name: "Save reordered PDF" }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download doc-reordered.pdf" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("doc-reordered.pdf");
  const out = await PDFDocument.load(await readFile(await download.path()));
  expect(out.getPages().map((p) => p.getWidth())).toEqual([202, 201, 200]);
  expect(uploads).toEqual([]);
});

test("reorder tool is linked from the home tools grid", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/reorder-pdf"]').first()).toBeVisible();
});
