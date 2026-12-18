export type NumberingMode = "simple" | "bates";
export type SimpleFormat = "n" | "page-n" | "page-n-of-total" | "n-slash-total";
export type VerticalEdge = "top" | "bottom";
export type HorizontalAlign = "left" | "center" | "right";
export type LabelPosition = `${VerticalEdge}-${HorizontalAlign}`;

export type NumberingOptions = {
  mode: NumberingMode;
  format: SimpleFormat;
  /** Number printed on the first numbered page. */
  start: number;
  prefix: string;
  suffix: string;
  /** Bates zero-padding width. */
  digits: number;
  position: LabelPosition;
  fontSize: number;
  /** 1-based, inclusive range of pages that get a number. */
  firstPage: number;
  lastPage: number;
};

export const SIMPLE_FORMATS: readonly { value: SimpleFormat; label: string }[] = [
  { value: "n", label: "1" },
  { value: "page-n", label: "Page 1" },
  { value: "page-n-of-total", label: "Page 1 of 9" },
  { value: "n-slash-total", label: "1 / 9" },
];

export const POSITIONS: readonly LabelPosition[] = [
  "top-left",
  "top-center",
  "top-right",
  "bottom-left",
  "bottom-center",
  "bottom-right",
];

export const DEFAULT_POSITION: Record<NumberingMode, LabelPosition> = {
  simple: "bottom-center",
  bates: "bottom-right",
};

export const LIMITS = {
  fontSize: { min: 8, max: 24 },
  digits: { min: 1, max: 10 },
  affixLength: 20,
  maxStart: 999_999_999,
} as const;

export function defaultOptions(pageCount: number): NumberingOptions {
  return {
    mode: "simple",
    format: "n",
    start: 1,
    prefix: "",
    suffix: "",
    digits: 6,
    position: DEFAULT_POSITION.simple,
    fontSize: 11,
    firstPage: 1,
    lastPage: Math.max(1, pageCount),
  };
}

export function splitPosition(position: LabelPosition): [VerticalEdge, HorizontalAlign] {
  const [edge, align] = position.split("-");
  return [edge === "top" ? "top" : "bottom", align === "left" ? "left" : align === "right" ? "right" : "center"];
}

export function numberedPageCount(options: Pick<NumberingOptions, "firstPage" | "lastPage">) {
  return Math.max(0, options.lastPage - options.firstPage + 1);
}

/** The label for the page at `pageIndex` (0-based, in the document), or null when it is outside the range. */
export function formatLabel(options: NumberingOptions, pageIndex: number): string | null {
  const offset = pageIndex + 1 - options.firstPage;
  if (offset < 0 || pageIndex + 1 > options.lastPage) return null;
  const n = options.start + offset;
  if (options.mode === "bates") {
    return `${options.prefix}${String(n).padStart(options.digits, "0")}${options.suffix}`;
  }
  const total = options.start + numberedPageCount(options) - 1;
  switch (options.format) {
    case "page-n":
      return `Page ${n}`;
    case "page-n-of-total":
      return `Page ${n} of ${total}`;
    case "n-slash-total":
      return `${n} / ${total}`;
    default:
      return String(n);
  }
}

export type OptionErrors = Partial<Record<"start" | "digits" | "prefix" | "suffix" | "range" | "fontSize", string>>;

// Standard PDF fonts only cover a Latin character set; printable ASCII is always safe.
const PRINTABLE_ASCII = /^[\x20-\x7E]*$/;

const isWhole = (value: number) => Number.isInteger(value);

export function validateOptions(options: NumberingOptions, pageCount: number): OptionErrors {
  const errors: OptionErrors = {};
  if (!isWhole(options.start) || options.start < 0 || options.start > LIMITS.maxStart) {
    errors.start = "Enter a whole number from 0.";
  }
  if (!isWhole(options.fontSize) || options.fontSize < LIMITS.fontSize.min || options.fontSize > LIMITS.fontSize.max) {
    errors.fontSize = `Use a size from ${LIMITS.fontSize.min} to ${LIMITS.fontSize.max} pt.`;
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
  if (options.mode === "bates") {
    if (!isWhole(options.digits) || options.digits < LIMITS.digits.min || options.digits > LIMITS.digits.max) {
      errors.digits = `Use ${LIMITS.digits.min} to ${LIMITS.digits.max} digits.`;
    }
    for (const field of ["prefix", "suffix"] as const) {
      const value = options[field];
      if (value.length > LIMITS.affixLength) errors[field] = `Keep it to ${LIMITS.affixLength} characters.`;
      else if (!PRINTABLE_ASCII.test(value)) errors[field] = "Use letters, numbers and basic punctuation only.";
    }
  }
  return errors;
}

export const hasErrors = (errors: OptionErrors) => Object.keys(errors).length > 0;
