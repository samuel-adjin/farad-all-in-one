/**
 * Turns the coarse 256 px person mask into a clean cut-out.
 *
 * Upscaled to a phone photo, one mask pixel covers ~15 image pixels, so the
 * mask edge can be off by a wide band. Inside that band we decide by colour:
 * passport photos are taken against plain walls, so pixels that look like
 * the wall are background. Works on plain arrays so it can be unit-tested.
 */

export type Rgb = { r: number; g: number; b: number };

export const TRIMAP = { background: 0, unknown: 1, person: 2 } as const;

/** Width of the uncertain band in image pixels: two mask pixels. */
export function bandWidth(width: number, height: number, maskSize = 256): number {
  return Math.max(2, Math.ceil(Math.max(width, height) / maskSize) * 2);
}

/** Per-pixel count of `off` pixels within a (2r+1)² window, via two running sums. */
function windowCount(on: Uint8Array, width: number, height: number, radius: number): Uint32Array {
  const rows = new Uint32Array(on.length);
  for (let y = 0; y < height; y++) {
    const row = y * width;
    let sum = 0;
    for (let x = -radius; x < width; x++) {
      const add = x + radius;
      if (add < width) sum += on[row + add] ? 0 : 1;
      const drop = x - radius - 1;
      if (drop >= 0) sum -= on[row + drop] ? 0 : 1;
      if (x >= 0) rows[row + x] = sum;
    }
  }
  const out = new Uint32Array(on.length);
  for (let x = 0; x < width; x++) {
    let sum = 0;
    for (let y = -radius; y < height; y++) {
      const add = y + radius;
      if (add < height) sum += rows[add * width + x] ?? 0;
      const drop = y - radius - 1;
      if (drop >= 0) sum -= rows[drop * width + x] ?? 0;
      if (y >= 0) out[y * width + x] = sum;
    }
  }
  return out;
}

/** Sure person, sure background, and the unknown band between them. */
export function buildTrimap(confidence: ArrayLike<number>, width: number, height: number, band: number): Uint8Array {
  const person = new Uint8Array(width * height);
  const background = new Uint8Array(width * height);
  for (let i = 0; i < person.length; i++) {
    const isPerson = (confidence[i] ?? 0) > 0.5;
    person[i] = isPerson ? 1 : 0;
    background[i] = isPerson ? 0 : 1;
  }
  // A pixel is "sure" when no pixel of the other kind is within `band`.
  const notPerson = windowCount(person, width, height, band);
  const notBackground = windowCount(background, width, height, band);
  const trimap = new Uint8Array(width * height);
  for (let i = 0; i < trimap.length; i++) {
    trimap[i] = notPerson[i] === 0 ? TRIMAP.person : notBackground[i] === 0 ? TRIMAP.background : TRIMAP.unknown;
  }
  return trimap;
}

export const BLOCK = 32;

/** Samples further than this from the typical wall colour are ignored. */
const WALL_OUTLIER = 60;

/**
 * Wall colour per 32 × 32 block, from background pixels, so uneven lighting
 * is handled. Samples unlike the typical (median) wall colour are skipped, in
 * case the mask mislabelled part of the person. Blocks with none borrow the
 * nearest block that has some.
 */
export function backgroundGrid(pixels: ArrayLike<number>, trimap: ArrayLike<number>, width: number, height: number) {
  const columns = Math.ceil(width / BLOCK);
  const rows = Math.ceil(height / BLOCK);
  const typical = estimateBackground(pixels, trimap);
  const sums = new Float64Array(columns * rows * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (trimap[i] !== TRIMAP.background) continue;
      const far = Math.hypot(
        (pixels[i * 4] ?? 0) - typical.r,
        (pixels[i * 4 + 1] ?? 0) - typical.g,
        (pixels[i * 4 + 2] ?? 0) - typical.b,
      );
      if (far > WALL_OUTLIER) continue;
      const cell = (Math.floor(y / BLOCK) * columns + Math.floor(x / BLOCK)) * 4;
      sums[cell] = (sums[cell] ?? 0) + (pixels[i * 4] ?? 0);
      sums[cell + 1] = (sums[cell + 1] ?? 0) + (pixels[i * 4 + 1] ?? 0);
      sums[cell + 2] = (sums[cell + 2] ?? 0) + (pixels[i * 4 + 2] ?? 0);
      sums[cell + 3] = (sums[cell + 3] ?? 0) + 1;
    }
  }
  const filled: (Rgb | null)[] = [];
  for (let cell = 0; cell < columns * rows; cell++) {
    const count = sums[cell * 4 + 3] ?? 0;
    filled.push(
      count > 0
        ? { r: (sums[cell * 4] ?? 0) / count, g: (sums[cell * 4 + 1] ?? 0) / count, b: (sums[cell * 4 + 2] ?? 0) / count }
        : null,
    );
  }
  const fallback = typical;
  const grid: Rgb[] = filled.map((colour, cell) => {
    if (colour) return colour;
    // Nearest block with wall pixels, searching outward ring by ring.
    const cx = cell % columns;
    const cy = Math.floor(cell / columns);
    for (let ring = 1; ring < Math.max(columns, rows); ring++) {
      for (let dy = -ring; dy <= ring; dy++) {
        for (let dx = -ring; dx <= ring; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
          const x = cx + dx;
          const y = cy + dy;
          if (x < 0 || y < 0 || x >= columns || y >= rows) continue;
          const found = filled[y * columns + x];
          if (found) return found;
        }
      }
    }
    return fallback;
  });
  return (x: number, y: number): Rgb => grid[Math.floor(y / BLOCK) * columns + Math.floor(x / BLOCK)] ?? fallback;
}

/** Typical wall colour: the per-channel median of the background pixels. */
export function estimateBackground(pixels: ArrayLike<number>, trimap: ArrayLike<number>): Rgb {
  const histograms = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)] as const;
  let count = 0;
  for (let i = 0; i < trimap.length; i++) {
    if (trimap[i] !== TRIMAP.background) continue;
    for (let channel = 0; channel < 3; channel++) {
      const value = Math.round(pixels[i * 4 + channel] ?? 0);
      histograms[channel][value] = (histograms[channel][value] ?? 0) + 1;
    }
    count++;
  }
  if (count === 0) return { r: 255, g: 255, b: 255 };
  const median = (histogram: Uint32Array) => {
    let seen = 0;
    for (let value = 0; value < 256; value++) {
      seen += histogram[value] ?? 0;
      if (seen * 2 >= count) return value;
    }
    return 255;
  };
  return { r: median(histograms[0]), g: median(histograms[1]), b: median(histograms[2]) };
}

/**
 * Alpha for every pixel. In the unknown band, pixels close to the local wall
 * colour become transparent. `strength` (0..1) widens what counts as wall.
 */
export function keyAlpha(
  pixels: ArrayLike<number>,
  trimap: ArrayLike<number>,
  width: number,
  height: number,
  wallAt: (x: number, y: number) => Rgb,
  strength: number,
): Uint8ClampedArray {
  const low = 12 + 30 * Math.min(1, Math.max(0, strength));
  const high = low + 35;
  const alpha = new Uint8ClampedArray(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const kind = trimap[i];
      if (kind === TRIMAP.person) {
        alpha[i] = 255;
        continue;
      }
      if (kind === TRIMAP.background) continue;
      const wall = wallAt(x, y);
      const distance = Math.hypot(
        (pixels[i * 4] ?? 0) - wall.r,
        (pixels[i * 4 + 1] ?? 0) - wall.g,
        (pixels[i * 4 + 2] ?? 0) - wall.b,
      );
      const t = Math.min(1, Math.max(0, (distance - low) / (high - low)));
      alpha[i] = Math.round(t * t * (3 - 2 * t) * 255);
    }
  }
  return soften(alpha, width, height);
}

/** 3 × 3 mean so the cut edge isn't jagged. */
function soften(src: Uint8ClampedArray, width: number, height: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sum = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= height) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= width) continue;
          sum += src[yy * width + xx] ?? 0;
          count++;
        }
      }
      out[y * width + x] = Math.round(sum / count);
    }
  }
  return out;
}

/**
 * Edge pixels are a blend of person and wall. Un-mix the wall colour
 * (C = a·F + (1 − a)·B, solved for F) so it doesn't tint the new background.
 * Mutates `pixels` (RGBA) in place.
 */
export function decontaminate(
  pixels: Uint8ClampedArray,
  alpha: ArrayLike<number>,
  width: number,
  wallAt: (x: number, y: number) => Rgb,
): void {
  for (let i = 0; i < alpha.length; i++) {
    const a = (alpha[i] ?? 0) / 255;
    if (a <= 0 || a >= 1) continue;
    const wall = wallAt(i % width, Math.floor(i / width));
    const o = i * 4;
    pixels[o] = ((pixels[o] ?? 0) - (1 - a) * wall.r) / a;
    pixels[o + 1] = ((pixels[o + 1] ?? 0) - (1 - a) * wall.g) / a;
    pixels[o + 2] = ((pixels[o + 2] ?? 0) - (1 - a) * wall.b) / a;
  }
}

/**
 * Alpha for the person plus the local wall colour lookup. Doesn't touch the
 * pixels, so it can run on a smaller copy of a large photo.
 */
export function computeMatte(
  pixels: ArrayLike<number>,
  confidence: ArrayLike<number>,
  width: number,
  height: number,
  strength: number,
  maskSize = 256,
) {
  const trimap = buildTrimap(confidence, width, height, bandWidth(width, height, maskSize));
  // Sample the wall from sure-background pixels; if the band swallowed them
  // all (tiny image), use whatever the model called background.
  const hasSure = trimap.some((kind) => kind === TRIMAP.background);
  const samples = hasSure
    ? trimap
    : Uint8Array.from({ length: trimap.length }, (_, i) => ((confidence[i] ?? 0) > 0.5 ? TRIMAP.person : TRIMAP.background));
  const wallAt = backgroundGrid(pixels, samples, width, height);
  return { alpha: keyAlpha(pixels, trimap, width, height, wallAt, strength), wallAt };
}

/** The whole pipeline: returns alpha and cleans edge colours in `pixels`. */
export function cutOut(
  pixels: Uint8ClampedArray,
  confidence: ArrayLike<number>,
  width: number,
  height: number,
  strength: number,
  /** Longest side of the model's mask, which sets how far off its edge can be. */
  maskSize = 256,
): Uint8ClampedArray {
  const { alpha, wallAt } = computeMatte(pixels, confidence, width, height, strength, maskSize);
  decontaminate(pixels, alpha, width, wallAt);
  return alpha;
}
