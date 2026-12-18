import { describe, expect, it } from "vitest";
import { makePngFile, TINY_PNG } from "@/test/fixtures/pdf";
import { checkImageFile, readImageInfo } from "./validate-image";

/** Minimal JPEG header: SOI, an APP0 segment, then SOF0 declaring 640×480. */
const JPEG = Uint8Array.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x01, 0xe0, 0x02, 0x80, 0x03, 0x00, 0x00,
]);

describe("readImageInfo", () => {
  it("reads PNG and JPEG sizes from their headers", () => {
    expect(readImageInfo(TINY_PNG)).toEqual({ format: "png", width: 1, height: 1 });
    expect(readImageInfo(JPEG)).toEqual({ format: "jpg", width: 640, height: 480 });
  });
  it("rejects other bytes", () => {
    expect(readImageInfo(new TextEncoder().encode("GIF89a......"))).toBeNull();
  });
});

describe("checkImageFile", () => {
  it("accepts a real PNG", async () => {
    await expect(checkImageFile(makePngFile())).resolves.toEqual({ ok: true, info: { format: "png", width: 1, height: 1 } });
  });
  it("checks size before reading", async () => {
    await expect(checkImageFile(makePngFile(), 10)).resolves.toEqual({ ok: false, reason: "too-large" });
  });
  it("does not trust the name or MIME type", async () => {
    const fake = new File(["not an image"], "photo.png", { type: "image/png" });
    await expect(checkImageFile(fake)).resolves.toEqual({ ok: false, reason: "not-image" });
  });
  it("flags a truncated JPEG", async () => {
    await expect(checkImageFile(new Blob([JPEG.slice(0, 6)]))).resolves.toEqual({ ok: false, reason: "unreadable" });
  });
});
