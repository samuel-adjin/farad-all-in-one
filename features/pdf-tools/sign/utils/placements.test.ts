import { describe, expect, it } from "vitest";
import { viewportOf, type PageGeometry } from "@/features/pdf-tools/shared/utils/coords";
import {
  commit,
  EMPTY_HISTORY,
  fitSignatureRect,
  fitTextRect,
  textRectAt,
  updateText,
  formatSigningDate,
  initialSignatureRect,
  initialTextRect,
  redo,
  removePlacement,
  resizeRect,
  signedFileName,
  TEXT_SIZE,
  textWidth,
  undo,
  updateRect,
  type Placement,
} from "./placements";

const portrait: PageGeometry = { view: [0, 0, 600, 800], rotate: 0 };
const sideways: PageGeometry = { view: [0, 0, 600, 800], rotate: 90 };
const sig: Placement = { kind: "signature", id: "p1", pageIndex: 0, assetId: "a1", rect: { x: 10, y: 10, width: 100, height: 50 } };

describe("initialSignatureRect", () => {
  it("centres the signature at 30% of the page width, keeping its aspect ratio", () => {
    expect(initialSignatureRect(portrait, 300, 100)).toEqual({ x: 210, y: 370, width: 180, height: 60 });
  });

  it("swaps axes on a sideways page so it looks right on screen", () => {
    // On screen the page is 800 wide, so the signature is 240 × 80 across, which is 80 × 240 in user space.
    expect(initialSignatureRect(sideways, 300, 100)).toEqual({ x: 260, y: 280, width: 80, height: 240 });
  });

  it("never grows taller than the page", () => {
    const rect = initialSignatureRect({ view: [0, 0, 600, 50], rotate: 0 }, 100, 300);
    expect(rect.height).toBeLessThanOrEqual(50);
  });
});

describe("initialTextRect", () => {
  it("is one line tall and centred", () => {
    const rect = initialTextRect(portrait, "Dec 19, 2026");
    expect(rect.height).toBe(TEXT_SIZE);
    expect(rect.x + rect.width / 2).toBeCloseTo(300);
  });
});

describe("resizeRect", () => {
  it("scales about the centre", () => {
    expect(resizeRect({ x: 100, y: 100, width: 100, height: 50 }, 2, portrait)).toEqual({ x: 50, y: 75, width: 200, height: 100 });
  });

  it("won't shrink below a usable size", () => {
    const rect = resizeRect({ x: 100, y: 100, width: 30, height: 10 }, 0.1, portrait);
    expect(rect.width).toBeCloseTo(24);
    expect(rect.height).toBeCloseTo(8);
  });

  it("won't grow past the page, and stays on it", () => {
    const rect = resizeRect({ x: 500, y: 700, width: 100, height: 100 }, 20, portrait);
    expect(rect.width).toBeLessThanOrEqual(600);
    expect(rect.height).toBeLessThanOrEqual(800);
    expect(rect.x).toBeGreaterThanOrEqual(0);
    expect(rect.y + rect.height).toBeLessThanOrEqual(800);
  });
});

describe("history", () => {
  it("undoes and redoes placement changes", () => {
    const placed = commit(EMPTY_HISTORY, [sig]);
    const moved = commit(placed, updateRect(placed.present, "p1", { x: 50, y: 50, width: 100, height: 50 }));
    expect(undo(moved).present).toEqual([sig]);
    expect(redo(undo(moved)).present[0]?.rect.x).toBe(50);
    const removed = commit(moved, removePlacement(moved.present, "p1"));
    expect(removed.present).toEqual([]);
    expect(undo(EMPTY_HISTORY)).toBe(EMPTY_HISTORY);
  });
});

describe("names and dates", () => {
  it("adds -signed to the file name", () => {
    expect(signedFileName("Lease.PDF")).toBe("Lease-signed.pdf");
    expect(signedFileName(".pdf")).toBe("document-signed.pdf");
  });

  it("formats the date with characters standard fonts can show", () => {
    expect(formatSigningDate(new Date(2026, 11, 19))).toBe("Dec 19, 2026");
  });
});

describe("fitSignatureRect", () => {
  it("fits the signature inside a box, centred and keeping its shape", () => {
    expect(fitSignatureRect({ x: 0, y: 0, width: 200, height: 40 }, 0, 100, 50)).toEqual({ x: 60, y: 0, width: 80, height: 40 });
  });

  it("swaps sides on a sideways page", () => {
    expect(fitSignatureRect({ x: 0, y: 0, width: 40, height: 200 }, 90, 100, 50)).toEqual({ x: 0, y: 60, width: 40, height: 80 });
  });
});

describe("click-to-type text boxes", () => {
  it("starts a box at the clicked point, one line tall", () => {
    const viewport = viewportOf(portrait);
    // 100px across and 50px down from the top-left corner of an 800pt-tall page.
    const rect = textRectAt(100, 50, viewport, portrait, "Hi", TEXT_SIZE);
    expect(rect.x).toBeCloseTo(100);
    expect(rect.y).toBeCloseTo(800 - 50 - TEXT_SIZE);
    expect(rect.width).toBeCloseTo(textWidth("Hi"));
    expect(rect.height).toBeCloseTo(TEXT_SIZE);
  });

  it("keeps the box on the page near an edge", () => {
    const rect = textRectAt(590, 795, viewportOf(portrait), portrait, "A long line of text", TEXT_SIZE);
    expect(rect.x + rect.width).toBeLessThanOrEqual(600);
    expect(rect.y).toBeGreaterThanOrEqual(0);
  });

  it("runs along the page's height on a sideways page", () => {
    const rect = textRectAt(100, 50, viewportOf(sideways), sideways, "Hi", TEXT_SIZE);
    expect(rect.width).toBeCloseTo(TEXT_SIZE);
    expect(rect.height).toBeCloseTo(textWidth("Hi"));
  });

  it("fits the width to new words and keeps the size", () => {
    const rect = { x: 10, y: 10, width: 5, height: 20 };
    expect(fitTextRect(rect, "Hello", portrait)).toEqual({ ...rect, width: textWidth("Hello", 20) });
  });

  it("changes only the text placement asked for", () => {
    const rect = { x: 0, y: 0, width: 1, height: 1 };
    const placements: Placement[] = [
      { kind: "text", id: "a", pageIndex: 0, text: "old", rect },
      { kind: "signature", id: "b", pageIndex: 0, assetId: "s", rect },
    ];
    expect(updateText(placements, "a", "new", { ...rect, width: 2 })[0]).toMatchObject({ text: "new", rect: { width: 2 } });
    expect(updateText(placements, "b", "new", rect)[1]).toEqual(placements[1]);
  });
});
