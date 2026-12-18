import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

async function pdf(name: string, pages: number) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([200 + i, 200]);
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) };
}

test("homepage links to the Merge PDF tool", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Quick PDF tools that keep your files private.");
  await page.getByRole("link", { name: "Choose files" }).click();
  await expect(page).toHaveURL(/\/merge-pdf$/);
  await expect(page.getByRole("heading", { level: 1, name: "Merge PDF" })).toBeVisible();
});

test("anonymous user merges PDFs in the browser and downloads the result", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });

  await page.goto("/merge-pdf");
  await expect(page).toHaveTitle(/Merge PDF/);
  await page.locator('input[type="file"]').setInputFiles([await pdf("first.pdf", 2), await pdf("second.pdf", 3)]);
  await expect(page.getByText("3 pages ·")).toBeVisible();

  await page.getByRole("button", { name: "Merge 2 files" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download merged PDF" }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toBe("first-merged.pdf");
  const merged = await PDFDocument.load(await readFile(await download.path()));
  expect(merged.getPageCount()).toBe(5);
  // Nothing was sent to a server.
  expect(uploads).toEqual([]);
});

test("user previews pages, excludes one and moves another before merging", async ({ page }) => {
  await page.goto("/merge-pdf");
  // Page widths identify pages: A = 200, 201, 202; B = 200, 201.
  await page.locator('input[type="file"]').setInputFiles([await pdf("a.pdf", 3), await pdf("b.pdf", 2)]);

  // Real thumbnails render in the browser.
  await expect(page.locator('img[src^="blob:"]').first()).toBeVisible();

  await page.getByRole("button", { name: "Pages", exact: true }).click();
  await expect(page.locator('ol[aria-label^="Pages in the merged PDF"] img[src^="blob:"]')).toHaveCount(5);

  await page.getByRole("checkbox", { name: "Include page 2 of a.pdf" }).uncheck();
  await page.getByRole("button", { name: "Actions for A page 1" }).click();
  await page.getByRole("menuitem", { name: "Move to end" }).click();

  await page.getByRole("button", { name: "Merge 4 pages" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download merged PDF" }).click();
  const merged = await PDFDocument.load(await readFile(await (await downloadPromise).path()));
  // A3, B1, B2, A1 — A2 excluded.
  expect(merged.getPages().map((p) => p.getWidth())).toEqual([202, 200, 201, 200]);
});

test("merge page has a canonical URL and no ad scripts", async ({ page }) => {
  await page.goto("/merge-pdf");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/merge-pdf$/);
  await expect(page.getByRole("complementary", { name: "Advertisement" })).toBeAttached();
  expect(await page.locator("script[src*='ads']").count()).toBe(0);
});
