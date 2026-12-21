import { describe, expect, it } from "vitest";
import { checkImageFile, outputFileName, sniffImageType } from "./image-file";

const bytes = (...values: number[]) => new Uint8Array(values);
const ascii = (text: string) => Array.from(text, (char) => char.charCodeAt(0));

describe("image file checks", () => {
  it("recognises PNG, JPEG and WebP by their bytes", () => {
    expect(sniffImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("png");
    expect(sniffImageType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("jpeg");
    expect(sniffImageType(bytes(...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WEBP")))).toBe("webp");
    expect(sniffImageType(bytes(...ascii("%PDF-1.7")))).toBeNull();
  });

  it("rejects oversized files and files that only claim to be images", async () => {
    expect(await checkImageFile(new Blob([new Uint8Array(10)]), 5)).toEqual({ ok: false, reason: "too-large" });
    const fake = new File(["not an image"], "photo.jpg", { type: "image/jpeg" });
    expect(await checkImageFile(fake)).toEqual({ ok: false, reason: "not-image" });
  });

  it("builds safe output names", () => {
    expect(outputFileName("holiday.PNG", "-resized", "jpg")).toBe("holiday-resized.jpg");
    expect(outputFileName('a<b>:".webp', "", "png")).toBe("ab.png");
    expect(outputFileName(".jpg", "-x", "jpg")).toBe("image-x.jpg");
  });
});
