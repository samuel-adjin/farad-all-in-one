import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { hex, pageContent } from "./helpers/pdf-content";

/** A synthetic blank form page. */
async function form() {
  const doc = await PDFDocument.create();
  doc.addPage([400, 400]);
  return { name: "form.pdf", mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) };
}

test("anonymous user types text onto a page and downloads the PDF", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });

  await page.goto("/add-text");
  await expect(page).toHaveTitle(/Add text to PDF/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/add-text$/);
  await page.locator('input[type="file"][accept*="pdf"]').setInputFiles([await form()]);
  await expect(page.getByText("1 page ·")).toBeVisible();

  // The Add text tool is already selected on this page.
  const layer = page.getByRole("button", { name: "Place text on page 1" });
  await layer.click({ position: { x: 40, y: 40 } });
  const field = page.getByRole("textbox", { name: "New text" });
  await field.fill("Jane Doe\nApproved");
  await page.getByRole("button", { name: "Larger text" }).click();
  await field.press("Control+Enter");

  const added = page.getByRole("button", { name: /^Added text 1: “Jane Doe/ });
  await expect(added).toBeVisible();
  await added.focus();
  await page.keyboard.press("ArrowRight");

  await page.getByRole("button", { name: "Save edited PDF" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download form-edited.pdf" }).click();
  const download = await downloadPromise;

  const content = await pageContent(await readFile(await download.path()));
  expect(content).toContain(`<${hex("Jane Doe")}> Tj`);
  expect(content).toContain(`<${hex("Approved")}> Tj`);
  expect(content).toMatch(/\/\S+ 13 Tf/); // 12 pt default, one step larger
  expect(uploads).toEqual([]);
});

test("add text is linked from the home tools grid and from Edit PDF", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/add-text"]').first()).toBeVisible();
  await page.goto("/edit-pdf");
  await expect(page.locator('a[href="/add-text"]').first()).toBeVisible();
});
