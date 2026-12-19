import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDict, PDFDocument, PDFName } from "pdf-lib";
import { hex, pageContent } from "./helpers/pdf-content";

async function blankPdf(name: string) {
  const doc = await PDFDocument.create();
  doc.addPage([300, 400]);
  doc.addPage([300, 400]);
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) };
}

const imageCount = (doc: PDFDocument, pageIndex: number) =>
  doc.getPage(pageIndex).node.Resources()?.lookupMaybe(PDFName.of("XObject"), PDFDict)?.keys().length ?? 0;

test("anonymous user types, draws and places a signature with the date, then downloads the PDF", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });

  await page.goto("/sign-pdf");
  await expect(page).toHaveTitle(/sign pdf/i);
  await page.locator('input[type="file"][accept*="pdf"]').first().setInputFiles([await blankPdf("lease.pdf")]);
  await expect(page.getByText("2 pages ·")).toBeVisible();

  // Type a signature and place it.
  await page.getByRole("textbox", { name: "Your name" }).fill("Ada Lovelace");
  await page.getByRole("button", { name: "Use this signature" }).click();
  await page.getByRole("button", { name: "Place on page 1" }).click();

  // Swap to a drawn signature and place that too.
  await page.getByRole("button", { name: "Change" }).click();
  await page.getByText("Draw", { exact: true }).click();
  const pad = page.getByRole("img", { name: /signature pad/i });
  await pad.scrollIntoViewIfNeeded();
  const box = await pad.boundingBox();
  if (!box) throw new Error("pad not visible");
  await page.mouse.move(box.x + 30, box.y + box.height * 0.6);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.4, { steps: 10 });
  await page.mouse.up();
  await page.getByRole("button", { name: "Use this signature" }).click();
  await page.getByRole("button", { name: "Place on page 1" }).click();

  // Add the date, then nudge it with the keyboard.
  const dateText = await page.getByRole("textbox", { name: "Text to add" }).inputValue();
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("button", { name: new RegExp(`^Text “${dateText}”\\. Arrow keys`) }).press("ArrowDown");

  const list = page.getByRole("region", { name: "On this page" });
  await expect(list.getByRole("listitem")).toHaveCount(3);

  await page.getByRole("button", { name: "Save signed PDF" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download lease-signed.pdf" }).click();
  const bytes = await readFile(await (await downloadPromise).path());

  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBe(2);
  expect(imageCount(doc, 0)).toBe(2);
  expect(imageCount(doc, 1)).toBe(0);
  expect(await pageContent(bytes)).toContain(hex(dateText));
  expect(uploads).toEqual([]);
});

test("sign tool is linked from the home tools grid", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/sign-pdf"]').first()).toBeVisible();
});
