import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

const JPEG = [0xff, 0xd8, 0xff];
const PNG = [0x89, 0x50, 0x4e, 0x47];

/** Records any request that could carry file data off the device. */
function trackUploads(page: Page) {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") uploads.push(`${request.method()} ${request.url()}`);
  });
  return uploads;
}

/** Width and height from a JPEG's start-of-frame marker. */
function jpegSize(bytes: Buffer) {
  let offset = 2;
  while (offset < bytes.length) {
    const marker = bytes[offset + 1] ?? 0;
    const length = bytes.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { width: bytes.readUInt16BE(offset + 7), height: bytes.readUInt16BE(offset + 5) };
    }
    offset += 2 + length;
  }
  throw new Error("No JPEG frame found");
}

async function download(page: Page, linkName: string | RegExp) {
  const pending = page.waitForEvent("download");
  await page.getByRole("link", { name: linkName }).click();
  const file = await pending;
  return { name: file.suggestedFilename(), bytes: await readFile(await file.path()) };
}

test("resizes a photo to under 20 KB without uploading it", async ({ page }) => {
  const uploads = trackUploads(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const photo = await page.screenshot({ type: "png", fullPage: true });
  expect(photo.byteLength).toBeGreaterThan(20 * 1024);

  await page.goto("/resize-image-to-20kb");
  await expect(page.getByRole("heading", { level: 1, name: "Resize image to 20 KB" })).toBeVisible();
  await page.locator('input[type="file"]').first().setInputFiles({ name: "home.png", mimeType: "image/png", buffer: photo });
  await page.getByRole("button", { name: "Resize image" }).click();
  await expect(page.getByRole("heading", { name: "Under 20 KB", exact: true })).toBeVisible();

  const result = await download(page, /Download JPG/);
  expect(result.name).toBe("home-resized.jpg");
  expect([...result.bytes.subarray(0, 3)]).toEqual(JPEG);
  expect(result.bytes.byteLength).toBeLessThanOrEqual(20 * 1024);
  expect(uploads).toEqual([]);
});

test("makes a custom-size photo with a white background", async ({ page }) => {
  const uploads = trackUploads(page);
  await page.goto("/");
  const photo = await page.screenshot({ type: "jpeg", quality: 80 });

  await page.goto("/passport-photo");
  await page.locator('input[type="file"]').first().setInputFiles({ name: "me.jpg", mimeType: "image/jpeg", buffer: photo });
  await expect(page.getByText("We couldn’t find a face", { exact: false })).toBeVisible({ timeout: 30_000 });

  await page.getByLabel("Photo size").selectOption("custom");
  await page.getByLabel("Unit").selectOption("px");
  await page.getByRole("textbox", { name: "Width" }).fill("600");
  await page.getByRole("textbox", { name: "Height" }).fill("800");
  await page.getByText("White", { exact: true }).click();
  await expect(page.getByRole("radio", { name: "White" })).toBeChecked();
  await page.getByRole("slider", { name: "Clean edges" }).fill("0.8");

  await page.getByRole("button", { name: "Make passport photo" }).click();
  const digital = await download(page, "Download photo");
  expect(digital.name).toBe("me-custom-photo.jpg");
  expect(jpegSize(digital.bytes)).toEqual({ width: 600, height: 800 });
  expect(uploads).toEqual([]);
});

test("makes a passport photo and a print sheet", async ({ page }) => {
  const uploads = trackUploads(page);
  await page.goto("/");
  const photo = await page.screenshot({ type: "jpeg", quality: 80 });

  await page.goto("/us-passport-photo");
  await page.locator('input[type="file"]').first().setInputFiles({ name: "me.jpg", mimeType: "image/jpeg", buffer: photo });
  await expect(page.getByLabel("Photo size")).toHaveValue("us");
  // The on-device models load and run; this screenshot has no face in it.
  await expect(page.getByText("We couldn’t find a face", { exact: false })).toBeVisible({ timeout: 30_000 });
  await page.getByRole("slider", { name: "Head size" }).fill("1.5");
  await page.getByRole("button", { name: "Make passport photo" }).click();
  await expect(page.getByRole("heading", { name: "Your photo is ready" })).toBeVisible();

  const digital = await download(page, "Download photo");
  const sheet = await download(page, "Download print sheet");
  expect(sheet.name).toBe("me-us-print-4x6.jpg");
  expect([...sheet.bytes.subarray(0, 3)]).toEqual(JPEG);
  expect(digital.name).toBe("me-us-photo.jpg");
  expect([...digital.bytes.subarray(0, 3)]).toEqual(JPEG);
  expect(uploads).toEqual([]);
});

test("makes a typed signature as a transparent PNG", async ({ page }) => {
  await page.goto("/signature-maker");
  await page.getByRole("textbox", { name: "Your name" }).fill("Ada Lovelace");
  await page.getByRole("button", { name: "Make signature" }).click();
  const result = await download(page, "Download PNG");
  expect(result.name).toBe("signature-ada-lovelace.png");
  expect([...result.bytes.subarray(0, 4)]).toEqual(PNG);
});

test("creates an invoice PDF", async ({ page }) => {
  const uploads = trackUploads(page);
  await page.goto("/invoice-generator");
  await page.getByLabel("Your name or business").fill("Studio Example");
  await page.getByLabel("Client name").fill("Client Co");
  await page.getByLabel("Item 1 description").fill("Website design");
  await page.getByLabel("Item 1 unit price").fill("1200");
  await page.getByRole("button", { name: "Create invoice PDF" }).click();

  const result = await download(page, "Download invoice PDF");
  expect(result.name).toBe("invoice-INV-0001.pdf");
  const doc = await PDFDocument.load(result.bytes);
  expect(doc.getTitle()).toBe("Invoice INV-0001");
  expect(uploads).toEqual([]);
});

test("makes a Wi-Fi QR code", async ({ page }) => {
  await page.goto("/wifi-qr-code");
  await page.getByLabel("Network name (SSID)").fill("Guest");
  await page.getByRole("textbox", { name: "Password" }).fill("welcome-in");
  await expect(page.getByRole("img", { name: "QR code to join the Guest network" })).toBeVisible();
  const result = await download(page, "Download PNG");
  expect(result.name).toBe("wifi-guest.png");
  expect([...result.bytes.subarray(0, 4)]).toEqual(PNG);
});

test("shows a PDF's page count and sizes", async ({ page }) => {
  const source = await PDFDocument.create();
  source.addPage([595.28, 841.89]);
  source.addPage([595.28, 841.89]);
  source.setTitle("Synthetic test file");
  const bytes = Buffer.from(await source.save());

  await page.goto("/pdf-info");
  await page.locator('input[type="file"]').setInputFiles({ name: "test.pdf", mimeType: "application/pdf", buffer: bytes });
  await expect(page.getByText("A4 portrait · 210 × 297 mm")).toBeVisible();
  await expect(page.getByText("Synthetic test file")).toBeVisible();
});

test("compresses a PDF to a target size", async ({ page }) => {
  const source = await PDFDocument.create();
  source.addPage();
  const bytes = Buffer.from(await source.save());

  await page.goto("/compress-pdf-to-100kb");
  await page.locator('input[type="file"]').setInputFiles({ name: "small.pdf", mimeType: "application/pdf", buffer: bytes });
  await page.getByRole("button", { name: "Compress to 100 KB" }).click();
  await expect(page.getByRole("heading", { name: "Under 100 KB", exact: true })).toBeVisible();
});

test("guides, manifest and icons are served", async ({ page, request }) => {
  await page.goto("/guides");
  await page.getByRole("link", { name: /How to reduce PDF size for email/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "How to reduce PDF size for email" })).toBeVisible();
  await page.getByRole("link", { name: "Open Compress PDF" }).first().click();
  await expect(page).toHaveURL(/\/compress-pdf$/);

  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.share_target.action).toBe("/open");
  const icon = await request.get("/icon/192");
  expect(icon.headers()["content-type"]).toContain("image/png");
  expect((await request.get("/sw.js")).headers()["cache-control"]).toContain("no-cache");
});
