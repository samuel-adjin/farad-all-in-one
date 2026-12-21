import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test("anonymous user turns a link into a QR code without sending it", async ({ page }) => {
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET" || request.url().includes("example.com")) uploads.push(request.url());
  });

  await page.goto("/link-to-qr-code");
  await expect(page).toHaveTitle(/Link to QR code/);

  await page.getByRole("textbox", { name: "Link" }).fill("example.com/menu");
  await expect(page.getByRole("img", { name: "QR code for https://example.com/menu" })).toBeVisible();

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download PNG" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("qr-example-com.png");
  const bytes = await readFile(await download.path());
  // PNG signature.
  expect([...bytes.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);

  expect(uploads).toEqual([]);
});

test("rejects links that are not web addresses", async ({ page }) => {
  await page.goto("/link-to-qr-code");
  await page.getByRole("textbox", { name: "Link" }).fill("javascript:alert(1)");
  await page.getByRole("textbox", { name: "Link" }).blur();
  await expect(page.getByText("Only http and https links are supported.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download PNG" })).toBeDisabled();
});
