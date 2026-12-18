import { describe, expect, it } from "vitest";
import {
  fileTag,
  isCustomized,
  isInterleaved,
  movePage,
  nextTagIndex,
  pagesForFile,
  regroupByFiles,
  resetPages,
  togglePage,
} from "./page-order";

const ids = (pages: { id: string }[]) => pages.map((p) => p.id);
const ab = () => [...pagesForFile("a", 3), ...pagesForFile("b", 2)];

describe("fileTag", () => {
  it("labels files A to Z, then AA onwards", () => {
    expect([0, 1, 25, 26, 27, 51, 52].map(fileTag)).toEqual(["A", "B", "Z", "AA", "AB", "AZ", "BA"]);
  });
  it("reuses the lowest free tag", () => {
    expect(nextTagIndex([0, 2])).toBe(1);
    expect(nextTagIndex([])).toBe(0);
  });
});

describe("page order", () => {
  it("starts uncustomized with every page in file order", () => {
    const pages = ab();
    expect(ids(pages)).toEqual(["a:0", "a:1", "a:2", "b:0", "b:1"]);
    expect(isCustomized(pages, ["a", "b"])).toBe(false);
    expect(isInterleaved(pages, ["a", "b"])).toBe(false);
  });

  it("excludes a page without moving it", () => {
    const pages = togglePage(ab(), "a:1");
    expect(ids(pages)).toEqual(["a:0", "a:1", "a:2", "b:0", "b:1"]);
    expect(pages[1].included).toBe(false);
    expect(isCustomized(pages, ["a", "b"])).toBe(true);
    expect(isInterleaved(pages, ["a", "b"])).toBe(false);
  });

  it("moves the first page of A to the very end", () => {
    const pages = movePage(ab(), 0, 4);
    expect(ids(pages)).toEqual(["a:1", "a:2", "b:0", "b:1", "a:0"]);
    expect(isCustomized(pages, ["a", "b"])).toBe(true);
    expect(isInterleaved(pages, ["a", "b"])).toBe(true);
  });

  it("ignores out-of-range moves", () => {
    expect(ids(movePage(ab(), 0, 9))).toEqual(ids(ab()));
  });

  it("detects reordering within a file and file order changes", () => {
    expect(isCustomized(movePage(ab(), 0, 1), ["a", "b"])).toBe(true);
    expect(isCustomized(regroupByFiles(ab(), ["b", "a"]), ["b", "a"])).toBe(false);
  });

  it("regroups by a new file order, keeping each file's page order and exclusions", () => {
    const custom = togglePage(movePage(ab(), 0, 4), "b:1");
    const regrouped = regroupByFiles(custom, ["b", "a"]);
    expect(ids(regrouped)).toEqual(["b:0", "b:1", "a:1", "a:2", "a:0"]);
    expect(regrouped.find((p) => p.id === "b:1")?.included).toBe(false);
  });

  it("drops pages of files that are gone when regrouping", () => {
    expect(ids(regroupByFiles(ab(), ["b"]))).toEqual(["b:0", "b:1"]);
  });

  it("resets to every page in original order", () => {
    const messy = togglePage(movePage(movePage(ab(), 0, 4), 3, 0), "a:2");
    const reset = resetPages(messy, ["a", "b"]);
    expect(ids(reset)).toEqual(ids(ab()));
    expect(reset.every((p) => p.included)).toBe(true);
  });
});
