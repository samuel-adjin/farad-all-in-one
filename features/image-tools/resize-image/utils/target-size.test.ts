import { describe, expect, it } from "vitest";
import { parsePositiveInt, resolveSize } from "./target-size";

const original = { width: 4000, height: 3000 };

describe("resolveSize", () => {
  it("keeps the original when no dimensions are given", () => {
    expect(resolveSize(original, { width: null, height: null, keepRatio: true })).toEqual(original);
  });
  it("derives the missing side from the aspect ratio", () => {
    expect(resolveSize(original, { width: 800, height: null, keepRatio: true })).toEqual({ width: 800, height: 600 });
    expect(resolveSize(original, { width: null, height: 300, keepRatio: true })).toEqual({ width: 400, height: 300 });
  });
  it("fits inside a box when the ratio is kept, and stretches when it isn't", () => {
    expect(resolveSize(original, { width: 600, height: 600, keepRatio: true })).toEqual({ width: 600, height: 450 });
    expect(resolveSize(original, { width: 600, height: 600, keepRatio: false })).toEqual({ width: 600, height: 600 });
  });
});

describe("parsePositiveInt", () => {
  it("accepts whole positive numbers only", () => {
    expect(parsePositiveInt("120")).toBe(120);
    expect(parsePositiveInt(" 7 ")).toBe(7);
    expect(parsePositiveInt("0")).toBeNull();
    expect(parsePositiveInt("1.5")).toBeNull();
    expect(parsePositiveInt("abc")).toBeNull();
    expect(parsePositiveInt("999999")).toBeNull();
  });
});
