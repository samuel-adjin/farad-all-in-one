import { describe, expect, it } from "vitest";
import { backgroundGrid, bandWidth, buildTrimap, cutOut, decontaminate, estimateBackground, TRIMAP } from "./matte";

const SIZE = 200;
const CENTER = 100;
const RADIUS = 60;
const WALL = [225, 225, 228];
const PERSON = [190, 40, 40];

const inDisc = (x: number, y: number, radius = RADIUS) => (x - CENTER) ** 2 + (y - CENTER) ** 2 <= radius ** 2;

/** A red disc (the "person") on a light wall. */
function scene(wall: (x: number, y: number) => number[] = () => WALL) {
  const pixels = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const [r, g, b] = inDisc(x, y) ? PERSON : wall(x, y);
      pixels.set([r ?? 0, g ?? 0, b ?? 0, 255], (y * SIZE + x) * 4);
    }
  }
  return pixels;
}

/** What the model gives: blocky (8 × 8 grid upscaled) and too generous around the edge. */
function coarseMask() {
  const cell = SIZE / 8;
  const confidence = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const cx = (Math.floor(x / cell) + 0.5) * cell;
      const cy = (Math.floor(y / cell) + 0.5) * cell;
      confidence[y * SIZE + x] = inDisc(cx, cy, RADIUS + cell * 0.5) ? 1 : 0;
    }
  }
  return confidence;
}

describe("cutOut", () => {
  it("leaves no trace of the wall, even where the mask spills over it", () => {
    const pixels = scene();
    const confidence = coarseMask();
    // The coarse mask really does cover wall pixels; that's the bug being fixed.
    const spilled = [...confidence].filter((value, i) => value > 0.5 && !inDisc(i % SIZE, Math.floor(i / SIZE))).length;
    expect(spilled).toBeGreaterThan(500);

    const alpha = cutOut(pixels, confidence, SIZE, SIZE, 0.5, 8);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const value = alpha[y * SIZE + x] ?? 0;
        if (!inDisc(x, y, RADIUS + 2)) expect(value, `wall at ${x},${y}`).toBeLessThanOrEqual(10);
        if (inDisc(x, y, RADIUS - 2)) expect(value, `person at ${x},${y}`).toBe(255);
      }
    }
  });

  it("handles a wall with a lighting gradient", () => {
    const pixels = scene((x) => [170 + Math.round(x * 0.4), 170 + Math.round(x * 0.4), 175 + Math.round(x * 0.4)]);
    const alpha = cutOut(pixels, coarseMask(), SIZE, SIZE, 0.5, 8);
    const leftovers = [...alpha].filter((value, i) => value > 10 && !inDisc(i % SIZE, Math.floor(i / SIZE), RADIUS + 2));
    expect(leftovers).toEqual([]);
  });

  it("removes more near-wall pixels at a higher strength", () => {
    // A ring slightly off the wall colour, like a shadow or a fringe.
    const pixels = scene((x, y) => (inDisc(x, y, RADIUS + 4) ? [195, 195, 200] : WALL));
    const kept = (strength: number) =>
      [...cutOut(pixels.slice(), coarseMask(), SIZE, SIZE, strength, 8)].filter((value) => value > 128).length;
    expect(kept(1)).toBeLessThan(kept(0));
  });
});

describe("buildTrimap", () => {
  it("marks a band of the given width around the edge as unknown", () => {
    // Left half person.
    const confidence = Array.from({ length: 40 * 10 }, (_, i) => (i % 40 < 20 ? 1 : 0));
    const trimap = buildTrimap(confidence, 40, 10, 3);
    const row = [...trimap.slice(5 * 40, 6 * 40)];
    expect(row.slice(0, 17).every((value) => value === TRIMAP.person)).toBe(true);
    expect(row.slice(17, 23).every((value) => value === TRIMAP.unknown)).toBe(true);
    expect(row.slice(23).every((value) => value === TRIMAP.background)).toBe(true);
  });

  it("sizes the band to two mask pixels", () => {
    expect(bandWidth(4000, 3000)).toBe(32);
    expect(bandWidth(200, 200)).toBe(2);
  });
});

describe("backgroundGrid", () => {
  it("uses the local wall colour and fills blocks without wall pixels", () => {
    const pixels = scene((x) => (x < 100 ? [210, 210, 210] : [240, 240, 240]));
    const trimap = new Uint8Array(SIZE * SIZE).map((_, i) =>
      inDisc(i % SIZE, Math.floor(i / SIZE), RADIUS + 5) ? TRIMAP.person : TRIMAP.background,
    );
    const wallAt = backgroundGrid(pixels, trimap, SIZE, SIZE);
    expect(wallAt(5, 5).r).toBeCloseTo(210);
    expect(wallAt(195, 5).r).toBeCloseTo(240);
    expect(wallAt(CENTER, CENTER).r).toBeGreaterThanOrEqual(210);
  });
});

describe("estimateBackground", () => {
  it("takes the median of background pixels, ignoring the person and outliers", () => {
    const pixels = [0, 0, 200, 255, 0, 0, 190, 255, 9, 9, 9, 255, 255, 0, 0, 255];
    const trimap = [TRIMAP.background, TRIMAP.background, TRIMAP.background, TRIMAP.person];
    expect(estimateBackground(pixels, trimap)).toEqual({ r: 0, g: 0, b: 190 });
  });
});

describe("decontaminate", () => {
  it("removes the wall colour from edge pixels", () => {
    // 50% red person over a blue wall.
    const pixels = new Uint8ClampedArray([128, 0, 128, 255, 10, 20, 30, 255, 40, 50, 60, 255]);
    decontaminate(pixels, [128, 255, 0], 3, () => ({ r: 0, g: 0, b: 255 }));
    expect(pixels[0]).toBeGreaterThan(250);
    expect(pixels[2]).toBeLessThanOrEqual(3);
    expect([...pixels.slice(4)]).toEqual([10, 20, 30, 255, 40, 50, 60, 255]);
  });
});
