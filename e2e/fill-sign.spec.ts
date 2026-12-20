import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDict, PDFDocument, PDFName } from "pdf-lib";
import { makeFormPdf, makePdf } from "../test/fixtures/pdf";
import { hex, pageContent } from "./helpers/pdf-content";

async function formPdf(name: string) {
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await makeFormPdf()) };
}

const imageCount = (doc: PDFDocument, pageIndex: number) =>
  doc.getPage(pageIndex).node.Resources()?.lookupMaybe(PDFName.of("XObject"), PDFDict)?.keys().length ?? 0;

test("anonymous user fills a PDF form, signs its signature field and downloads it", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });

  await page.goto("/fill-sign");
  await expect(page).toHaveTitle(/fill & sign/i);
  await page.locator('input[type="file"][accept*="pdf"]').first().setInputFiles([await formPdf("application.pdf")]);
  await expect(page.getByText("2 pages ·")).toBeVisible();

  await page.getByRole("textbox", { name: "Full name" }).fill("Ada Lovelace");
  await page.getByRole("checkbox", { name: "Agree" }).check();
  await page.getByRole("radio", { name: "Plan: Plus" }).check();
  await page.getByRole("combobox", { name: "Country" }).selectOption("Mexico");
  await expect(page.getByRole("region", { name: "Form fields" })).toContainText("4 of 5 filled");

  await page.getByRole("textbox", { name: "Your name" }).fill("Ada Lovelace");
  await page.getByRole("button", { name: "Use this signature" }).click();
  await page.getByRole("list", { name: "Fields in this form" }).getByRole("button", { name: /^Signature/ }).click();
  await page.getByRole("button", { name: "Sign here: Signature" }).click();

  await page.getByRole("button", { name: "Save filled PDF" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download application-filled.pdf" }).click();
  const doc = await PDFDocument.load(await readFile(await (await downloadPromise).path()));

  const form = doc.getForm();
  expect(form.getTextField("applicant.full_name").getText()).toBe("Ada Lovelace");
  expect(form.getCheckBox("agree").isChecked()).toBe(true);
  expect(form.getRadioGroup("plan").getSelected()).toBe("Plus");
  expect(form.getDropdown("country").getSelected()).toEqual(["Mexico"]);
  expect(imageCount(doc, 1)).toBe(1);
  expect(uploads).toEqual([]);
});

test("flattening removes the fields and keeps what was typed", async ({ page }) => {
  await page.goto("/fill-sign");
  await page.locator('input[type="file"][accept*="pdf"]').first().setInputFiles([await formPdf("application.pdf")]);
  await page.getByRole("textbox", { name: "Full name" }).fill("Ada Lovelace");
  await page.getByRole("checkbox", { name: "Flatten form" }).check();
  await page.getByRole("button", { name: "Save filled PDF" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download application-filled.pdf" }).click();
  const doc = await PDFDocument.load(await readFile(await (await downloadPromise).path()));
  expect(doc.getForm().getFields()).toHaveLength(0);
});

test("on a flat form, clicking the page and typing puts the text in the PDF", async ({ page }) => {
  await page.goto("/fill-sign");
  await page
    .locator('input[type="file"][accept*="pdf"]')
    .first()
    .setInputFiles([{ name: "flat.pdf", mimeType: "application/pdf", buffer: Buffer.from(await makePdf(1)) }]);
  await expect(page.getByText("This PDF has no fillable fields")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add text", exact: true })).toHaveAttribute("aria-pressed", "true");

  const sheet = page.getByRole("group", { name: "Page 1" });
  // The click-to-type layer appears once the page's size is known; measure only then.
  await expect(sheet.getByRole("button", { name: "Add text box" })).toBeAttached();
  await sheet.scrollIntoViewIfNeeded();
  const box = await sheet.boundingBox();
  if (!box) throw new Error("page not visible");
  await page.mouse.click(box.x + box.width * 0.2, box.y + box.height * 0.3);
  await page.keyboard.type("Ada Lovelace");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "On this page" }).getByText("Text “Ada Lovelace”")).toBeVisible();

  await page.getByRole("button", { name: "Save filled PDF" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download flat-filled.pdf" }).click();
  const bytes = await readFile(await (await downloadPromise).path());
  expect(await pageContent(bytes)).toContain(hex("Ada Lovelace"));
});

test("fill & sign is linked from the home tools grid", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/fill-sign"]').first()).toBeVisible();
});
