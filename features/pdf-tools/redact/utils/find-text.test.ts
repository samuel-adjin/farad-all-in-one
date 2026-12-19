import { describe, expect, it } from "vitest";
import type { TextRun } from "@/features/pdf-tools/shared/utils/page-objects";
import { findMatches, searchPattern, textContains } from "./find-text";

const ANY = { matchCase: false, wholeWord: false };

function run(text: string, x = 100, width = text.length * 6): TextRun {
  return {
    id: "r",
    text,
    baseline: { x, y: 500 },
    fontSize: 12,
    font: "Helvetica",
    rect: { x, y: 497, width, height: 14.4 },
  };
}

describe("searchPattern", () => {
  it("is null for a blank query", () => {
    expect(searchPattern("   ", ANY)).toBeNull();
  });

  it("treats regex characters literally", () => {
    expect(findMatches("a.b", [run("axb a.b")], ANY).map((m) => m.text)).toEqual(["a.b"]);
    expect(findMatches("(555)", [run("call (555) now")], ANY)).toHaveLength(1);
  });
});

describe("findMatches", () => {
  it("finds every match, ignoring case by default", () => {
    const matches = findMatches("jane", [run("Jane Doe and JANE"), run("no match here")], ANY);
    expect(matches.map((m) => m.text)).toEqual(["Jane", "JANE"]);
  });

  it("respects match case", () => {
    expect(findMatches("jane", [run("Jane jane")], { matchCase: true, wholeWord: false }).map((m) => m.text)).toEqual(["jane"]);
  });

  it("respects whole words, including for non-English letters", () => {
    const options = { matchCase: false, wholeWord: true };
    expect(findMatches("Al", [run("Also Al, Ali")], options).map((m) => m.text)).toEqual(["Al"]);
    expect(findMatches("Jos", [run("José Jos")], options)).toHaveLength(1);
  });

  it("lets a space in the query match any run of whitespace", () => {
    expect(findMatches("Jane Doe", [run("Jane   Doe")], ANY).map((m) => m.text)).toEqual(["Jane   Doe"]);
  });

  it("covers the match with a margin on each side, within the line", () => {
    // 10 characters, 6pt each.
    const [match] = findMatches("34", [run("0123456789")], ANY);
    expect(match?.rect.x).toBeCloseTo(100 + 2.6 * 6);
    expect(match?.rect.width).toBeCloseTo(2.8 * 6);
    expect(match?.rect.y).toBe(497);
    expect(match?.rect.height).toBe(14.4);

    const [edge] = findMatches("01", [run("0123456789")], ANY);
    expect(edge?.rect.x).toBe(100);
  });

  it("skips empty lines", () => {
    expect(findMatches("a", [run("", 0, 0)], ANY)).toEqual([]);
  });
});

describe("textContains", () => {
  it("finds a term split across text items", () => {
    expect(textContains(["SEC", "RET-1", "23"], "secret-123", ANY)).toBe(true);
  });

  it("finds a phrase across items on separate lines", () => {
    expect(textContains(["Jane", "Doe"], "Jane Doe", ANY)).toBe(true);
  });

  it("is false when the term is gone", () => {
    expect(textContains(["Nothing to see"], "secret", ANY)).toBe(false);
  });
});
