import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { hex, pageContent } from "./helpers/pdf-content";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

/** A synthetic invoice: one line of text and one image. */
async function invoice() {
  const doc = await PDFDocument.create();
  const page = doc.addPage([400, 400]);
  page.drawText("Invoice total", { x: 40, y: 300, size: 18, font: await doc.embedFont(StandardFonts.Helvetica) });
  page.drawImage(await doc.embedPng(PNG), { x: 200, y: 60, width: 120, height: 80 });
  return { name: "invoice.pdf", mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) };
}


test("anonymous user changes text and images and downloads the edited PDF", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });

  await page.goto("/edit-pdf");
  await expect(page).toHaveTitle(/Edit PDF/);
  await page.locator('input[type="file"][accept*="pdf"]').setInputFiles([await invoice()]);
  await expect(page.getByText("1 page ·")).toBeVisible();

  await page.getByRole("button", { name: "Edit text: “Invoice total”" }).click();
  const field = page.getByRole("textbox", { name: "Replacement for “Invoice total”" });
  await field.fill("Amount due");
  await field.press("Enter");
  await expect(page.getByRole("button", { name: "Edit text: “Amount due”" })).toBeVisible();

  await page.getByRole("button", { name: "Image 1 on page 1" }).click();
  await page.getByRole("button", { name: "Remove image" }).click();
  await expect(page.getByRole("button", { name: "Image 1 on page 1 (removed)" })).toBeVisible();

  await page.locator('input[type="file"][accept*="image"]').setInputFiles([{ name: "logo.png", mimeType: "image/png", buffer: PNG }]);
  await expect(page.getByRole("button", { name: /^Added image 1/ })).toBeVisible();

  await page.getByRole("button", { name: "Save edited PDF" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download invoice-edited.pdf" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("invoice-edited.pdf");

  const content = await pageContent(await readFile(await download.path()));
  expect(content).toContain(`<${hex("Amount due")}> Tj`);
  expect(content.match(/ Do/g)?.length).toBeGreaterThanOrEqual(2); // original image + added image
  expect(uploads).toEqual([]);
});

test("edit tool is linked from the home tools grid", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/edit-pdf"]').first()).toBeVisible();
});
