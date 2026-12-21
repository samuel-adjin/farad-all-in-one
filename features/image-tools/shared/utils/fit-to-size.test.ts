import { describe, expect, it } from "vitest";
import { fitToSize, type Encoder } from "./fit-to-size";

/** Fake encoder: size grows with pixel count and quality, like a real JPEG encoder. */
const fakeEncoder = (fullSize: number) => {
  const calls: { scale: number; quality: number }[] = [];
  const encode: Encoder = async (scale, quality) => {
    calls.push({ scale, quality });
    return new Blob([new Uint8Array(Math.round(fullSize * scale * scale * quality))]);
  };
  return { encode, calls };
};

describe("fitToSize", () => {
  it("returns top quality when it already fits", async () => {
    const { encode, calls } = fakeEncoder(1000);
    const result = await fitToSize(encode, 2000);
    expect(result).toMatchObject({ scale: 1, quality: 0.92, reachedTarget: true });
    expect(calls).toHaveLength(1);
  });

  it("lowers quality before shrinking dimensions", async () => {
    const { encode } = fakeEncoder(1000);
    const result = await fitToSize(encode, 600);
    expect(result.reachedTarget).toBe(true);
    expect(result.scale).toBe(1);
    expect(result.blob.size).toBeLessThanOrEqual(600);
    expect(result.quality).toBeGreaterThan(0.5);
  });

  it("shrinks dimensions when quality alone can't fit", async () => {
    const { encode } = fakeEncoder(100_000);
    const result = await fitToSize(encode, 5000);
    expect(result.reachedTarget).toBe(true);
    expect(result.scale).toBeLessThan(1);
    expect(result.blob.size).toBeLessThanOrEqual(5000);
  });

  it("only searches scale for formats without quality", async () => {
    const { encode, calls } = fakeEncoder(10_000);
    const result = await fitToSize(encode, 2000, { qualityAdjustable: false, maxQuality: 1 });
    expect(result.reachedTarget).toBe(true);
    expect(new Set(calls.map((call) => call.quality))).toEqual(new Set([1]));
  });

  it("reports the smallest attempt when the target is impossible", async () => {
    const encode: Encoder = async () => new Blob([new Uint8Array(500)]);
    const result = await fitToSize(encode, 100);
    expect(result.reachedTarget).toBe(false);
    expect(result.blob.size).toBe(500);
  });

  it("stops when aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(fitToSize(fakeEncoder(1000).encode, 10, { signal: controller.signal })).rejects.toThrow("aborted");
  });
});
