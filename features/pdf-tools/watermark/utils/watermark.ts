export type WatermarkKind = "text" | "logo";
export type WatermarkLayout = "center" | "tiled";
export type WatermarkColor = "gray" | "red" | "blue" | "black";

export type WatermarkOptions = {
  kind: WatermarkKind;
  text: string;
  /** Text size in points. */
  fontSize: number;
  color: WatermarkColor;
  /** Logo width as a percentage of the displayed page width. */
  logoScale: number;
  /** 10–100. */
  opacity: number;
  /** Degrees, counter-clockwise, as the page is displayed. */
  rotation: number;
  layout: WatermarkLayout;
  /** 1-based, inclusive range of pages that get the watermark. */
  firstPage: number;
  lastPage: number;
};

/** RGB components from 0 to 1, as pdf-lib expects. */
export const COLORS: Record<WatermarkColor, { label: string; rgb: [number, number, number] }> = {
  gray: { label: "Grey", rgb: [0.45, 0.45, 0.45] },
  red: { label: "Red", rgb: [0.8, 0.1, 0.1] },
  blue: { label: "Blue", rgb: [0.1, 0.3, 0.75] },
  black: { label: "Black", rgb: [0, 0, 0] },
};

export const ROTATIONS: readonly { value: number; label: string }[] = [
  { value: 45, label: "Diagonal up" },
  { value: 0, label: "Horizontal" },
  { value: -45, label: "Diagonal down" },
];

export const LIMITS = {
  fontSize: { min: 12, max: 144 },
  logoScale: { min: 5, max: 100 },
  opacity: { min: 10, max: 100 },
  textLength: 60,
  logoBytes: 5 * 1024 * 1024,
} as const;

export function defaultOptions(pageCount: number): WatermarkOptions {
  return {
    kind: "text",
    text: "CONFIDENTIAL",
    fontSize: 60,
    color: "gray",
    logoScale: 40,
    opacity: 30,
    rotation: 45,
    layout: "center",
    firstPage: 1,
    lastPage: Math.max(1, pageCount),
  };
}

export function watermarkedPageCount(options: Pick<WatermarkOptions, "firstPage" | "lastPage">) {
  return Math.max(0, options.lastPage - options.firstPage + 1);
}

/** Size of the box that holds a `width` × `height` item turned by `degrees`. */
export function rotatedBounds(width: number, height: number, degrees: number) {
  const rad = (degrees * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  return { width: width * cos + height * sin, height: width * sin + height * cos };
}

/**
 * Centres for a repeating pattern that covers the whole page. Rows are offset
 * by half a step so the pattern reads as a brick wall, not a grid.
 */
export function tilePositions(pageWidth: number, pageHeight: number, itemWidth: number, itemHeight: number, gap: number) {
  const stepX = Math.max(1, itemWidth + gap);
  const stepY = Math.max(1, itemHeight + gap);
  const positions: { x: number; y: number }[] = [];
  let row = 0;
  for (let y = stepY / 2; y - itemHeight / 2 < pageHeight; y += stepY, row++) {
    const offset = row % 2 === 0 ? 0 : stepX / 2;
    for (let x = offset - stepX / 2; x - itemWidth / 2 < pageWidth; x += stepX) {
      if (x + itemWidth / 2 > 0) positions.push({ x, y });
    }
  }
  return positions;
}

export type OptionErrors = Partial<Record<"text" | "fontSize" | "logoScale" | "opacity" | "range" | "logo", string>>;

// Standard PDF fonts only cover a Latin character set; printable ASCII is always safe.
const PRINTABLE_ASCII = /^[\x20-\x7E]*$/;

const isWhole = (value: number) => Number.isInteger(value);
const inRange = (value: number, { min, max }: { min: number; max: number }) => isWhole(value) && value >= min && value <= max;

export function validateOptions(options: WatermarkOptions, pageCount: number, hasLogo: boolean): OptionErrors {
  const errors: OptionErrors = {};
  if (options.kind === "text") {
    if (options.text.trim() === "") errors.text = "Enter the text to stamp.";
    else if (options.text.length > LIMITS.textLength) errors.text = `Keep it to ${LIMITS.textLength} characters.`;
    else if (!PRINTABLE_ASCII.test(options.text)) errors.text = "Use letters, numbers and basic punctuation only.";
    if (!inRange(options.fontSize, LIMITS.fontSize)) {
      errors.fontSize = `Use a size from ${LIMITS.fontSize.min} to ${LIMITS.fontSize.max} pt.`;
    }
  } else {
    if (!hasLogo) errors.logo = "Choose a PNG or JPG logo.";
    if (!inRange(options.logoScale, LIMITS.logoScale)) {
      errors.logoScale = `Use ${LIMITS.logoScale.min}% to ${LIMITS.logoScale.max}%.`;
    }
  }
  if (!inRange(options.opacity, LIMITS.opacity)) {
    errors.opacity = `Use ${LIMITS.opacity.min}% to ${LIMITS.opacity.max}%.`;
  }
  if (
    !isWhole(options.firstPage) ||
    !isWhole(options.lastPage) ||
    options.firstPage < 1 ||
    options.lastPage > pageCount ||
    options.firstPage > options.lastPage
  ) {
    errors.range = `Choose pages between 1 and ${pageCount}, first page before last.`;
  }
  return errors;
}

export const hasErrors = (errors: OptionErrors) => Object.keys(errors).length > 0;
