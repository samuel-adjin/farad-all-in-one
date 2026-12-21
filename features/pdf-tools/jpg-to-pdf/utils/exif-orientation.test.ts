import { describe, expect, it } from "vitest";
import { makeJpeg } from "@/test/fixtures/images";
import { readJpegRotation } from "./exif-orientation";

describe("readJpegRotation", () => {
  it("maps EXIF orientation to a clockwise rotation", () => {
    expect(readJpegRotation(makeJpeg({ orientation: 6 }))).toBe(90);
    expect(readJpegRotation(makeJpeg({ orientation: 3 }))).toBe(180);
    expect(readJpegRotation(makeJpeg({ orientation: 8, littleEndian: true }))).toBe(270);
    expect(readJpegRotation(makeJpeg({ orientation: 1 }))).toBe(0);
  });

  it("returns 0 without EXIF or for non-JPEG bytes", () => {
    expect(readJpegRotation(makeJpeg())).toBe(0);
    expect(readJpegRotation(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(0);
  });
});
