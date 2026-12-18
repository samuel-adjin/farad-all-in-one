import { describe, expect, it } from "vitest";
import { describeRange, parseRanges, rangeToIndexes } from "./parse-ranges";

describe("parseRanges", () => {
  it("parses single pages and ranges in order", () => {
    expect(parseRanges("1-3, 5, 8-10", 10)).toEqual({
      ok: true,
      ranges: [
        { start: 1, end: 3 },
        { start: 5, end: 5 },
        { start: 8, end: 10 },
      ],
    });
  });

  it("fills open ends with the first or last page and accepts en dashes", () => {
    expect(parseRanges("-2; 9–", 12)).toEqual({
      ok: true,
      ranges: [
        { start: 1, end: 2 },
        { start: 9, end: 12 },
      ],
    });
  });

  it("allows overlapping ranges, one file each", () => {
    const result = parseRanges("1-3, 2-4", 4);
    expect(result.ok && result.ranges).toHaveLength(2);
  });

  it.each([
    ["", /at least one/],
    [" , ", /at least one/],
    ["abc", /isn’t a page or range/],
    ["1-2-3", /isn’t a page or range/],
    ["-", /isn’t a page or range/],
    ["0", /start at 1/],
    ["4-11", /past the last page\. This PDF has 10 pages/],
    ["7-3", /runs backwards\. Write it as 3-7/],
  ])("rejects %j", (input, message) => {
    const result = parseRanges(input, 10);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(message);
  });
});

describe("range helpers", () => {
  it("describes and expands ranges", () => {
    expect(describeRange({ start: 4, end: 4 })).toBe("4");
    expect(describeRange({ start: 2, end: 5 })).toBe("2–5");
    expect(rangeToIndexes({ start: 2, end: 4 })).toEqual([1, 2, 3]);
  });
});
