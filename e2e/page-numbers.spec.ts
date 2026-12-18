import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { hex, pageContent } from "./helpers/pdf-content";

async function pdf(name: string, pages: number) {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) doc.addPage([300, 400]);
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) };
}

test("anonymous user adds Bates numbers and downloads the PDF", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });

  await page.goto("/page-numbers");
  await expect(page).toHaveTitle(/page numbers/i);
  await page.locator('input[type="file"]').setInputFiles([await pdf("brief.pdf", 3)]);
  await expect(page.getByText("3 pages ·")).toBeVisible();

  await page.getByRole("radio", { name: /Bates/ }).check();
  await page.getByLabel("Prefix", { exact: true }).fill("ACME");
  await page.getByLabel("Start at", { exact: true }).fill("100");
  await page.getByRole("button", { name: "Add page numbers" }).click();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download brief-numbered.pdf" }).click();
  const download = await downloadPromise;
  const bytes = await readFile(await download.path());
  expect((await PDFDocument.load(bytes)).getPageCount()).toBe(3);
  expect(await pageContent(bytes)).toContain(`<${hex("ACME000100")}> Tj`);
  expect(uploads).toEqual([]);
});

test("page numbers tool is linked from the home tools grid", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/page-numbers"]').first()).toBeVisible();
});
