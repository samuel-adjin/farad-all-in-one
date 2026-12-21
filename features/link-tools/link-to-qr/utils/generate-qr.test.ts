import { describe, expect, it } from "vitest";
import { generateQr, qrFileBaseName } from "./generate-qr";

describe("generateQr", () => {
  it("returns PNG and SVG data URLs", async () => {
    const images = await generateQr("https://example.com/", { size: 256, errorCorrection: "M" });
    expect(images.pngDataUrl).toMatch(/^data:image\/png;base64,/);
    expect(decodeURIComponent(images.svgDataUrl)).toContain("<svg");
  });

  it("rejects text too long to encode", async () => {
    await expect(generateQr("a".repeat(5000), { size: 256, errorCorrection: "H" })).rejects.toThrow();
  });
});

describe("qrFileBaseName", () => {
  it("names the file after the host", () => {
    expect(qrFileBaseName("https://www.example.co.uk/path")).toBe("qr-example-co-uk");
    expect(qrFileBaseName("http://localhost:3000/")).toBe("qr-localhost");
  });
});
