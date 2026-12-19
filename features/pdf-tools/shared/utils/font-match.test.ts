import { describe, expect, it } from "vitest";
import { composeFont, cssFont, fontParts, matchFont, unsupportedChars } from "./font-match";

describe("matchFont", () => {
  it.each([
    ["ABCDEF+Arial-BoldMT", "sans-serif", "HelveticaBold"],
    ["TimesNewRomanPS-ItalicMT", "serif", "TimesRomanItalic"],
    ["Georgia-BoldItalic", "serif", "TimesRomanBoldItalic"],
    ["CourierNewPSMT", "monospace", "Courier"],
    ["Consolas-Bold", "", "CourierBold"],
    ["OpenSans-Italic", "sans-serif", "HelveticaOblique"],
    ["", "serif", "TimesRoman"],
    [undefined, undefined, "Helvetica"],
  ])("maps %s / %s to %s", (name, family, expected) => {
    expect(matchFont(name, family)).toBe(expected);
  });

  it("does not treat a sans-serif family as serif", () => {
    expect(matchFont("SourceSansPro-Regular", "sans-serif")).toBe("Helvetica");
  });
});

describe("cssFont", () => {
  it("describes weight and style", () => {
    expect(cssFont("TimesRomanBoldItalic")).toMatchObject({ fontWeight: 700, fontStyle: "italic" });
    expect(cssFont("Courier").fontFamily).toContain("monospace");
  });
});

describe("unsupportedChars", () => {
  it("allows Western European text and typographic punctuation", () => {
    expect(unsupportedChars("Café – “déjà vu” €5…")).toEqual([]);
    expect(unsupportedChars("Line one\nLine two")).toEqual([]);
  });
  it("lists characters standard fonts cannot draw, once each", () => {
    expect(unsupportedChars("Привет П ✓")).toEqual(["П", "р", "и", "в", "е", "т", "✓"]);
  });
});

describe("composeFont and fontParts", () => {
  it("builds every standard font key and splits it back", () => {
    for (const family of ["Helvetica", "TimesRoman", "Courier"] as const) {
      for (const bold of [false, true]) {
        for (const italic of [false, true]) {
          expect(fontParts(composeFont(family, bold, italic))).toEqual({ family, bold, italic });
        }
      }
    }
    expect(composeFont("TimesRoman", false, true)).toBe("TimesRomanItalic");
    expect(composeFont("Helvetica", true, true)).toBe("HelveticaBoldOblique");
  });
});
