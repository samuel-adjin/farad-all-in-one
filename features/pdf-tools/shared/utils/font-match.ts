/**
 * Embedded PDF fonts are usually subsets, so replacement text is drawn with
 * the closest of the 14 standard fonts instead. Keys match pdf-lib's
 * `StandardFonts` enum.
 */

export type FontKey =
  | "Helvetica"
  | "HelveticaBold"
  | "HelveticaOblique"
  | "HelveticaBoldOblique"
  | "TimesRoman"
  | "TimesRomanBold"
  | "TimesRomanItalic"
  | "TimesRomanBoldItalic"
  | "Courier"
  | "CourierBold"
  | "CourierOblique"
  | "CourierBoldOblique";

export type FontFamily = "Helvetica" | "TimesRoman" | "Courier";

const MONO = /courier|mono|consol|menlo|typewriter/i;
const SERIF = /times|serif|georgia|garamond|cambria|minion|palatino|book|roman/i;
const SANS = /sans|arial|helvetica|verdana|calibri|segoe|gothic/i;
const BOLD = /bold|black|heavy|semibold|demi/i;
const ITALIC = /italic|oblique/i;

/**
 * @param fontName the font's PostScript name, e.g. "ABCDEF+Arial-BoldMT"
 * @param fontFamily the generic family PDF.js reports, e.g. "serif"
 */
export function matchFont(fontName = "", fontFamily = ""): FontKey {
  // Drop the six-letter subset prefix.
  const name = fontName.replace(/^[A-Z]{6}\+/, "");
  const hint = `${name} ${fontFamily}`;
  const family: FontFamily = MONO.test(hint)
    ? "Courier"
    : SERIF.test(hint) && !SANS.test(name) && !/sans/i.test(fontFamily)
      ? "TimesRoman"
      : "Helvetica";
  const bold = BOLD.test(name);
  const italic = ITALIC.test(name);
  return composeFont(family, bold, italic);
}

export function composeFont(family: FontFamily, bold: boolean, italic: boolean): FontKey {
  if (family === "TimesRoman") {
    return bold && italic ? "TimesRomanBoldItalic" : bold ? "TimesRomanBold" : italic ? "TimesRomanItalic" : "TimesRoman";
  }
  const slant = italic ? "Oblique" : "";
  return `${family}${bold ? "Bold" : ""}${slant}` as const;
}

export function fontParts(key: FontKey): { family: FontFamily; bold: boolean; italic: boolean } {
  const family: FontFamily = key.startsWith("Courier") ? "Courier" : key.startsWith("Times") ? "TimesRoman" : "Helvetica";
  return { family, bold: key.includes("Bold"), italic: /Italic|Oblique/.test(key) };
}

/** How to show a standard font on screen so the preview resembles the output. */
export function cssFont(key: FontKey): { fontFamily: string; fontWeight: number; fontStyle: "normal" | "italic" } {
  const fontFamily = key.startsWith("Courier")
    ? '"Courier New", Courier, monospace'
    : key.startsWith("Times")
      ? '"Times New Roman", Times, serif'
      : "Helvetica, Arial, sans-serif";
  return {
    fontFamily,
    fontWeight: key.includes("Bold") ? 700 : 400,
    fontStyle: /Italic|Oblique/.test(key) ? "italic" : "normal",
  };
}

/** Windows-1252 characters outside Latin-1 that the standard fonts can draw. */
const CP1252_EXTRAS = new Set("€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ");

function isWinAnsi(char: string): boolean {
  const code = char.codePointAt(0) ?? 0;
  return (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff) || CP1252_EXTRAS.has(char);
}

/** Characters the standard fonts cannot encode, in order of first appearance. Line breaks are allowed. */
export function unsupportedChars(text: string): string[] {
  return [...new Set(Array.from(text).filter((char) => char !== "\n" && !isWinAnsi(char)))];
}
