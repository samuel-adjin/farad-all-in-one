/**
 * Common ID photo sizes. Requirements change, so the page tells people to
 * check their official guidance; these presets set the crop, pixel size and
 * where the head should sit.
 */

export type SpecGroup = "Passport" | "Visa" | "Lottery & ID";

export type PhotoSpec = {
  id: string;
  label: string;
  group: SpecGroup | "Custom";
  widthMm: number;
  heightMm: number;
  /** Pixels per inch for the digital file. Defaults to 300. */
  dpi?: number;
  /** Upload limit the portal uses, in KB. Pre-selects the size limit. */
  maxKb?: number;
  /** Crown-to-chin height as a fraction of the photo height. */
  headRatio: readonly [number, number];
  /** Eye line measured up from the bottom edge, as a fraction of the height. */
  eyeLine: readonly [number, number];
};

export const DPI = 300;
const MM_PER_INCH = 25.4;

// Shared geometry. ICAO 35 × 45 mm photos want a 32–36 mm head.
const ICAO_HEAD = [0.71, 0.8] as const;
const ICAO_EYES = [0.56, 0.7] as const;
const US_HEAD = [0.5, 0.69] as const;
const US_EYES = [0.56, 0.69] as const;
const GENERIC_HEAD = [0.6, 0.75] as const;
const GENERIC_EYES = [0.55, 0.7] as const;

const icao = (id: string, label: string, group: SpecGroup): PhotoSpec => ({
  id,
  label: `${label} · 35 × 45 mm`,
  group,
  widthMm: 35,
  heightMm: 45,
  headRatio: ICAO_HEAD,
  eyeLine: ICAO_EYES,
});

const twoByTwo = (id: string, label: string, group: SpecGroup, extra: Partial<PhotoSpec> = {}): PhotoSpec => ({
  id,
  label: `${label} · 2 × 2 in`,
  group,
  widthMm: 50.8,
  heightMm: 50.8,
  headRatio: US_HEAD,
  eyeLine: US_EYES,
  ...extra,
});

export const PHOTO_SPECS: readonly PhotoSpec[] = [
  // Passports
  twoByTwo("us", "US passport", "Passport"),
  icao("uk-eu", "UK, EU & Schengen passport", "Passport"),
  icao("india", "India passport", "Passport"),
  {
    id: "canada",
    label: "Canada passport · 50 × 70 mm",
    group: "Passport",
    widthMm: 50,
    heightMm: 70,
    headRatio: [0.44, 0.51],
    eyeLine: [0.55, 0.65],
  },
  icao("australia", "Australia passport", "Passport"),
  icao("germany", "Germany biometric passport", "Passport"),
  icao("japan", "Japan passport", "Passport"),
  icao("nigeria", "Nigeria passport", "Passport"),
  // Visas
  twoByTwo("us-visa", "US visa", "Visa"),
  icao("schengen-visa", "Schengen visa", "Visa"),
  icao("uk-visa", "UK visa", "Visa"),
  {
    id: "china",
    label: "China visa · 33 × 48 mm",
    group: "Visa",
    widthMm: 33,
    heightMm: 48,
    headRatio: [0.58, 0.69],
    eyeLine: [0.55, 0.68],
  },
  twoByTwo("india-visa", "India visa & OCI", "Visa"),
  icao("canada-visa", "Canada visa", "Visa"),
  {
    id: "japan-visa",
    label: "Japan visa · 45 × 45 mm",
    group: "Visa",
    widthMm: 45,
    heightMm: 45,
    headRatio: GENERIC_HEAD,
    eyeLine: GENERIC_EYES,
  },
  // Lottery & general ID
  twoByTwo("dv-lottery", "US DV lottery (600 × 600 px, 240 KB)", "Lottery & ID", { maxKb: 240 }),
  icao("id-35x45", "General ID", "Lottery & ID"),
  twoByTwo("id-2x2", "General ID", "Lottery & ID"),
];

export const SPEC_GROUPS: readonly SpecGroup[] = ["Passport", "Visa", "Lottery & ID"];

export const CUSTOM_SPEC_ID = "custom";

export function getPhotoSpec(id: string): PhotoSpec {
  return PHOTO_SPECS.find((spec) => spec.id === id) ?? (PHOTO_SPECS[0] as PhotoSpec);
}

export function mmToPx(mm: number, dpi = DPI): number {
  return Math.round((mm / MM_PER_INCH) * dpi);
}

/** Size of the digital file. */
export function specPixels(spec: PhotoSpec): { width: number; height: number } {
  const dpi = spec.dpi ?? DPI;
  return { width: mmToPx(spec.widthMm, dpi), height: mmToPx(spec.heightMm, dpi) };
}

/** Size of one photo on a 300 dpi print sheet, so prints come out at true size. */
export function printPixels(spec: PhotoSpec): { width: number; height: number } {
  return { width: mmToPx(spec.widthMm), height: mmToPx(spec.heightMm) };
}

// --- Custom sizes ------------------------------------------------------------

export type SizeUnit = "mm" | "in" | "px";

export type CustomSizeInput = { width: string; height: string; unit: SizeUnit; dpi: string };

export const DEFAULT_CUSTOM_SIZE: CustomSizeInput = { width: "35", height: "45", unit: "mm", dpi: "300" };

const UNIT_BOUNDS: Record<SizeUnit, { min: number; max: number; label: string }> = {
  mm: { min: 10, max: 200, label: "10–200 mm" },
  in: { min: 0.4, max: 8, label: "0.4–8 in" },
  px: { min: 100, max: 3000, label: "100–3000 px" },
};
const DPI_BOUNDS = { min: 72, max: 1200 };

export type CustomSizeResult = { ok: true; spec: PhotoSpec } | { ok: false; field: "width" | "height" | "dpi"; message: string };

function parseNumber(text: string): number | null {
  const value = Number(text.trim().replace(",", "."));
  return text.trim() !== "" && Number.isFinite(value) ? value : null;
}

/** Validates a user-entered size and turns it into a spec. */
export function parseCustomSpec(input: CustomSizeInput): CustomSizeResult {
  const dpi = parseNumber(input.dpi);
  if (dpi === null || dpi < DPI_BOUNDS.min || dpi > DPI_BOUNDS.max) {
    return { ok: false, field: "dpi", message: `Enter a resolution of ${DPI_BOUNDS.min}–${DPI_BOUNDS.max} dpi.` };
  }
  const bounds = UNIT_BOUNDS[input.unit];
  const toMm = (value: number) =>
    input.unit === "mm" ? value : input.unit === "in" ? value * MM_PER_INCH : (value / dpi) * MM_PER_INCH;

  const sides = { width: parseNumber(input.width), height: parseNumber(input.height) };
  for (const field of ["width", "height"] as const) {
    const value = sides[field];
    if (value === null || value < bounds.min || value > bounds.max) {
      return { ok: false, field, message: `Enter a ${field} of ${bounds.label}.` };
    }
  }
  const width = sides.width ?? 0;
  const height = sides.height ?? 0;
  return {
    ok: true,
    spec: {
      id: CUSTOM_SPEC_ID,
      label: `Custom · ${width} × ${height} ${input.unit}`,
      group: "Custom",
      widthMm: toMm(width),
      heightMm: toMm(height),
      dpi,
      headRatio: GENERIC_HEAD,
      eyeLine: GENERIC_EYES,
    },
  };
}

// --- Cropping ----------------------------------------------------------------

export type Crop = {
  /** Zoom factor: 1 means the photo just covers the frame. */
  zoom: number;
  /** Offset of the frame centre from the image centre, as a fraction of the image size. */
  offsetX: number;
  offsetY: number;
};

export const DEFAULT_CROP: Crop = { zoom: 1, offsetX: 0, offsetY: 0 };
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 6;

/**
 * The source rectangle that fills the frame. Offsets are clamped so the frame
 * never shows empty space outside the photo.
 */
export function cropRect(
  image: { width: number; height: number },
  frameAspect: number,
  crop: Crop,
): { x: number; y: number; width: number; height: number; crop: Crop } {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, crop.zoom));
  // Largest frame-shaped rectangle that fits in the image, then zoomed in.
  const coverWidth = Math.min(image.width, image.height * frameAspect);
  const width = coverWidth / zoom;
  const height = width / frameAspect;
  const maxX = (image.width - width) / 2;
  const maxY = (image.height - height) / 2;
  const dx = Math.max(-maxX, Math.min(maxX, crop.offsetX * image.width));
  const dy = Math.max(-maxY, Math.min(maxY, crop.offsetY * image.height));
  return {
    x: (image.width - width) / 2 + dx,
    y: (image.height - height) / 2 + dy,
    width,
    height,
    crop: { zoom, offsetX: dx / image.width, offsetY: dy / image.height },
  };
}

/** How many photos fit on a print sheet, with a small gap for cutting. */
export function sheetLayout(photo: { width: number; height: number }, sheet: { width: number; height: number }, gap: number) {
  const columns = Math.max(1, Math.floor((sheet.width + gap) / (photo.width + gap)));
  const rows = Math.max(1, Math.floor((sheet.height + gap) / (photo.height + gap)));
  return { columns, rows, count: columns * rows };
}

/** 4 × 6 in photo paper, the standard size at print shops. */
export const PRINT_SHEET_PX = { width: 6 * DPI, height: 4 * DPI };
