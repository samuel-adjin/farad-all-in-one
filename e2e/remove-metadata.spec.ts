import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

async function taggedPdf(name: string, pages: number) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([300, 400]);
  doc.setAuthor("Jane Secret");
  doc.setTitle("Merger plan");
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) };
}

test("anonymous user strips metadata without uploading the file", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });

  await page.goto("/remove-metadata");
  await expect(page).toHaveTitle(/remove pdf metadata/i);
  await page.locator('input[type="file"]').first().setInputFiles([await taggedPdf("plan.pdf", 2)]);
  await expect(page.getByText("Jane Secret")).toBeVisible();

  await page.getByRole("button", { name: "Remove metadata" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download plan-clean.pdf" }).click();
  const bytes = await readFile(await (await downloadPromise).path());

  expect(bytes.toString("latin1")).not.toMatch(/Jane Secret|Merger plan|\/Info\b|\/Producer\b/);
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  expect(doc.getPageCount()).toBe(2);
  expect(doc.getAuthor()).toBeUndefined();
  expect(uploads).toEqual([]);
});

test("remove metadata tool is linked from the home tools grid", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/remove-metadata"]').first()).toBeVisible();
});
