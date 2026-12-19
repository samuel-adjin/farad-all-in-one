import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { PDFDict, PDFDocument, PDFHexString, PDFName, StandardFonts } from "pdf-lib";

async function pdfWithText(name: string) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([300, 400]);
  page.drawText("Quarterly revenue grew", { x: 40, y: 340, size: 14, font });
  doc.addPage([300, 400]);
  return { name, mimeType: "application/pdf", buffer: Buffer.from(await doc.save()) };
}

function annotations(doc: PDFDocument, pageIndex: number) {
  const array = doc.getPage(pageIndex).node.Annots();
  return (array?.asArray() ?? []).map((ref) => doc.context.lookup(ref, PDFDict));
}

test("anonymous user highlights, comments and draws, then downloads the PDF", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(request.url());
  });

  await page.goto("/annotate-pdf");
  await expect(page).toHaveTitle(/annotate/i);
  await page.locator('input[type="file"]').first().setInputFiles([await pdfWithText("report.pdf")]);
  await expect(page.getByText("2 pages ·")).toBeVisible();

  // Highlight from the keyboard-friendly line list.
  await page.getByText("Highlight a line without dragging").click();
  await page.getByRole("button", { name: "Quarterly revenue grew" }).click();

  // Comment: click on the page, then type.
  await page.getByRole("button", { name: "Comment", exact: true }).click();
  // The page's label changes with the tool, so match its common start.
  const surface = page.getByRole("group", { name: /^Page\./ });
  // Mouse coordinates are viewport-relative, so bring the page on screen before measuring it.
  await surface.scrollIntoViewIfNeeded();
  const box = await surface.boundingBox();
  if (!box) throw new Error("page not visible");
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.6);
  await page.getByRole("textbox", { name: "Comment" }).fill("Source for this?");
  await page.getByRole("button", { name: "Save comment" }).click();

  // Draw a stroke.
  await page.getByRole("button", { name: "Draw", exact: true }).click();
  // Measure again: closing the comment editor changes the layout. Stay near the top, which is on screen.
  await surface.scrollIntoViewIfNeeded();
  const drawBox = await surface.boundingBox();
  if (!drawBox) throw new Error("page not visible");
  await page.mouse.move(drawBox.x + 40, drawBox.y + drawBox.height * 0.3);
  await page.mouse.down();
  await page.mouse.move(drawBox.x + 120, drawBox.y + drawBox.height * 0.35, { steps: 8 });
  await page.mouse.up();

  const list = page.getByRole("region", { name: "Annotations on this page" });
  await expect(list.getByRole("listitem")).toHaveCount(3);

  await page.getByRole("button", { name: "Save annotated PDF" }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download report-annotated.pdf" }).click();
  const bytes = await readFile(await (await downloadPromise).path());

  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBe(2);
  const dicts = annotations(doc, 0);
  expect(dicts.map((d) => d.get(PDFName.of("Subtype"))?.toString()).sort()).toEqual(["/Highlight", "/Ink", "/Popup", "/Text"]);
  const note = dicts.find((d) => d.get(PDFName.of("Subtype"))?.toString() === "/Text");
  expect(note?.lookup(PDFName.of("Contents"), PDFHexString).decodeText()).toBe("Source for this?");
  expect(annotations(doc, 1)).toEqual([]);
  expect(uploads).toEqual([]);
});

test("annotate tool is linked from the home tools grid", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="/annotate-pdf"]').first()).toBeVisible();
});
