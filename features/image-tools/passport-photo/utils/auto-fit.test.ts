import { describe, expect, it } from "vitest";
import { autoCrop, checkHeadSize, headExtent, type FaceBox } from "./auto-fit";
import { cropRect, getPhotoSpec, specPixels } from "./photo-specs";

const image = { width: 3000, height: 4000 };
const face: FaceBox = { x: 1300, y: 1500, width: 400, height: 500, eyes: { x: 1500, y: 1700 } };

describe("autoCrop", () => {
  it("sizes the head to the middle of the spec's range", () => {
    const spec = getPhotoSpec("us");
    const crop = autoCrop(image, face, spec);
    const rect = cropRect(image, 1, crop);
    const ratio = headExtent(face).height / rect.height;
    expect(ratio).toBeCloseTo((0.5 + 0.69) / 2, 2);
  });

  it("puts the eyes on the spec's eye line and centres the face", () => {
    const spec = getPhotoSpec("uk-eu");
    const crop = autoCrop(image, face, spec);
    const size = specPixels(spec);
    const rect = cropRect(image, size.width / size.height, crop);
    const eyesFromBottom = (rect.y + rect.height - 1700) / rect.height;
    expect(eyesFromBottom).toBeCloseTo(0.63, 2);
    expect(rect.x + rect.width / 2).toBeCloseTo(1500, 0);
  });

  it("clamps the zoom for a tiny face and keeps the frame inside the photo", () => {
    const small: FaceBox = { x: 100, y: 100, width: 20, height: 25 };
    const crop = autoCrop(image, small, getPhotoSpec("us"));
    expect(crop.zoom).toBe(6);
    const rect = cropRect(image, 1, crop);
    expect(rect.x).toBeGreaterThanOrEqual(0);
    expect(rect.y).toBeGreaterThanOrEqual(0);
  });
});

describe("checkHeadSize", () => {
  const spec = getPhotoSpec("us");

  it("passes the auto crop", () => {
    expect(checkHeadSize(image, face, spec, autoCrop(image, face, spec))).toBe("ok");
  });

  it("flags a head that is too small or too large", () => {
    expect(checkHeadSize(image, face, spec, { zoom: 1, offsetX: 0, offsetY: 0 })).toBe("too-small");
    expect(checkHeadSize(image, face, spec, { zoom: 6, offsetX: 0, offsetY: 0 })).toBe("too-large");
  });
});
