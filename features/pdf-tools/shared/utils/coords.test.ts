import { describe, expect, it } from "vitest";
import {
  applyMatrix,
  clampToPage,
  compose,
  clampPoint,
  deltaToPdf,
  pointToPdf,
  normalizeRotation,
  rectToViewport,
  unitSquareBounds,
  uprightPlacement,
  viewportOf,
} from "./coords";

const close = (actual: readonly number[], expected: readonly number[]) =>
  actual.forEach((value, i) => expect(value).toBeCloseTo(expected[i] ?? NaN));

describe("viewportOf", () => {
  it("flips y for an upright page", () => {
    const vp = viewportOf({ view: [0, 0, 200, 300], rotate: 0 });
    expect([vp.width, vp.height]).toEqual([200, 300]);
    close(applyMatrix(vp.transform, 0, 300), [0, 0]);
    close(applyMatrix(vp.transform, 200, 0), [200, 300]);
  });

  it("accounts for an offset page box", () => {
    const vp = viewportOf({ view: [50, 100, 250, 400], rotate: 0 });
    close(applyMatrix(vp.transform, 50, 400), [0, 0]);
    close(applyMatrix(vp.transform, 250, 100), [200, 300]);
  });

  it.each([
    [90, [300, 200], [0, 0], [300, 0]],
    [180, [200, 300], [200, 0], [200, 300]],
    [270, [300, 200], [300, 200], [0, 200]],
  ] as const)("handles /Rotate %i", (rotate, size, originAt, topLeftAt) => {
    const vp = viewportOf({ view: [0, 0, 200, 300], rotate });
    expect([vp.width, vp.height]).toEqual(size);
    close(applyMatrix(vp.transform, 0, 0), originAt);
    close(applyMatrix(vp.transform, 0, 300), topLeftAt);
  });

  it("scales", () => {
    const vp = viewportOf({ view: [0, 0, 200, 300], rotate: 0 }, 2);
    expect([vp.width, vp.height]).toEqual([400, 600]);
  });
});

describe("matrix helpers", () => {
  it("composes inner first, then outer", () => {
    const translate = [1, 0, 0, 1, 10, 20] as const;
    const scale = [2, 0, 0, 2, 0, 0] as const;
    close(applyMatrix(compose(translate, scale), 1, 1), [12, 22]);
  });

  it("finds the box an image is painted into", () => {
    expect(unitSquareBounds([100, 0, 0, 50, 10, 20])).toEqual({ x: 10, y: 20, width: 100, height: 50 });
  });

  it("maps rects to the rendered page and moves back", () => {
    const vp = viewportOf({ view: [0, 0, 200, 300], rotate: 0 });
    expect(rectToViewport({ x: 10, y: 250, width: 30, height: 20 }, vp.transform)).toEqual({ x: 10, y: 30, width: 30, height: 20 });
    close(deltaToPdf(5, 5, vp.transform), [5, -5]);
    const turned = viewportOf({ view: [0, 0, 200, 300], rotate: 90 });
    close(deltaToPdf(5, 0, turned.transform), [0, 5]);
  });

  it("normalizes angles", () => {
    expect([normalizeRotation(-90), normalizeRotation(450), normalizeRotation(180)]).toEqual([270, 90, 180]);
  });
});

describe("page bounds and placement", () => {
  it("keeps rects on the page", () => {
    const page = { view: [0, 0, 200, 300], rotate: 0 } as const;
    expect(clampToPage({ x: -10, y: 290, width: 50, height: 50 }, page)).toEqual({ x: 0, y: 250, width: 50, height: 50 });
    expect(clampToPage({ x: 0, y: 0, width: 500, height: 10 }, page).width).toBe(200);
  });

  it("anchors upright images on turned pages", () => {
    const rect = { x: 10, y: 20, width: 30, height: 40 };
    expect(uprightPlacement(rect, 0)).toEqual({ ...rect, angle: 0 });
    expect(uprightPlacement(rect, 90)).toEqual({ x: 40, y: 20, width: 40, height: 30, angle: 90 });
    expect(uprightPlacement(rect, 180)).toEqual({ x: 40, y: 60, width: 30, height: 40, angle: 180 });
    expect(uprightPlacement(rect, 270)).toEqual({ x: 10, y: 60, width: 40, height: 30, angle: 270 });
  });
});

describe("pointToPdf", () => {
  it("inverts the viewport transform at every rotation", () => {
    const geometry = { view: [0, 0, 200, 300] as const };
    for (const rotate of [0, 90, 180, 270]) {
      const vp = viewportOf({ ...geometry, rotate }, 1.5);
      const [sx, sy] = applyMatrix(vp.transform, 40, 70);
      const point = pointToPdf(sx, sy, vp.transform);
      close([point.x, point.y], [40, 70]);
    }
  });

  it("maps the top-left of an upright page to the top of user space", () => {
    const vp = viewportOf({ view: [0, 0, 200, 300], rotate: 0 });
    const point = pointToPdf(0, 0, vp.transform);
    close([point.x, point.y], [0, 300]);
  });
});

describe("clampPoint", () => {
  it("keeps a point on the page", () => {
    const geometry = { view: [0, 0, 200, 300] as const, rotate: 0 };
    expect(clampPoint({ x: -5, y: 400 }, geometry)).toEqual({ x: 0, y: 300 });
    expect(clampPoint({ x: 50, y: 60 }, geometry)).toEqual({ x: 50, y: 60 });
  });
});
