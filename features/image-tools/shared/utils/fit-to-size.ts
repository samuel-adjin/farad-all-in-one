/**
 * Finds the best-looking encoding that fits under a byte budget: highest
 * quality first, then smaller dimensions only when quality alone can't fit.
 * The encoder is injected so this stays pure and testable.
 */

export type Encoder = (scale: number, quality: number) => Promise<Blob>;

export type FitOptions = {
  /** Formats like PNG ignore quality, so only the scale is searched. */
  qualityAdjustable?: boolean;
  minQuality?: number;
  maxQuality?: number;
  /** Never shrink below this fraction of the original dimensions. */
  minScale?: number;
  signal?: AbortSignal;
};

export type FitResult = { blob: Blob; scale: number; quality: number; reachedTarget: boolean };

const QUALITY_STEPS = 7;

export class FitAbortedError extends Error {
  constructor() {
    super("aborted");
    this.name = "FitAbortedError";
  }
}

export async function fitToSize(encode: Encoder, targetBytes: number, options: FitOptions = {}): Promise<FitResult> {
  const { qualityAdjustable = true, minQuality = 0.3, maxQuality = 0.92, minScale = 0.05, signal } = options;
  const check = () => {
    if (signal?.aborted) throw new FitAbortedError();
  };

  let scale = 1;
  let smallest: FitResult | null = null;

  for (;;) {
    check();
    const best = await encode(scale, maxQuality);
    if (best.size <= targetBytes) return { blob: best, scale, quality: maxQuality, reachedTarget: true };

    let floor = best;
    let floorQuality = maxQuality;
    if (qualityAdjustable) {
      check();
      floor = await encode(scale, minQuality);
      floorQuality = minQuality;
      if (floor.size <= targetBytes) {
        // Binary search for the highest quality that still fits.
        let lo = minQuality;
        let hi = maxQuality;
        let fit = floor;
        let fitQuality = minQuality;
        for (let step = 0; step < QUALITY_STEPS; step++) {
          check();
          const mid = (lo + hi) / 2;
          const blob = await encode(scale, mid);
          if (blob.size <= targetBytes) {
            fit = blob;
            fitQuality = mid;
            lo = mid;
          } else {
            hi = mid;
          }
        }
        return { blob: fit, scale, quality: fitQuality, reachedTarget: true };
      }
    }

    if (!smallest || floor.size < smallest.blob.size) {
      smallest = { blob: floor, scale, quality: floorQuality, reachedTarget: false };
    }
    if (scale <= minScale) return smallest;
    // File size grows roughly with pixel count, so shrink each side by the square root, with a margin.
    const estimate = scale * Math.sqrt(targetBytes / floor.size) * 0.95;
    scale = Math.max(minScale, Math.min(estimate, scale * 0.9));
  }
}
