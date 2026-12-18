import { describe, expect, it } from "vitest";
import { identityOrder, isReordered, moveIndex, reverseOrder } from "./page-order";

describe("page order", () => {
  it("builds the original order", () => {
    expect(identityOrder(3)).toEqual([0, 1, 2]);
    expect(identityOrder(0)).toEqual([]);
  });

  it("moves a page forward and backward", () => {
    expect(moveIndex([0, 1, 2, 3], 0, 2)).toEqual([1, 2, 0, 3]);
    expect(moveIndex([0, 1, 2, 3], 3, 0)).toEqual([3, 0, 1, 2]);
  });

  it("ignores no-op and out-of-range moves", () => {
    const order = [0, 1, 2];
    expect(moveIndex(order, 1, 1)).toBe(order);
    expect(moveIndex(order, -1, 0)).toBe(order);
    expect(moveIndex(order, 0, 3)).toBe(order);
  });

  it("reverses and detects changes", () => {
    expect(reverseOrder([0, 1, 2])).toEqual([2, 1, 0]);
    expect(isReordered([0, 1, 2])).toBe(false);
    expect(isReordered([1, 0, 2])).toBe(true);
    expect(isReordered(reverseOrder(reverseOrder([0, 1])))).toBe(false);
  });
});
