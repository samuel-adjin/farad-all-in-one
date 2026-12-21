/** Page layout for images placed on PDF pages. All sizes are PDF points (1/72 in). */

export type PageSize = "fit" | "a4" | "letter";
export type Margin = "none" | "small";
export type LayoutOptions = { pageSize: PageSize; margin: Margin };

export const PAGE_SIZES: Record<Exclude<PageSize, "fit">, { width: number; height: number }> = {
  a4: { width: 595.28, height: 841.89 },
  letter: { width: 612, height: 792 },
};

export const MARGIN_POINTS: Record<Margin, number> = { none: 0, small: 18 };

/** Images carry no reliable DPI, so pixels are treated as 96 per inch, like a browser. */
const POINTS_PER_PIXEL = 72 / 96;
/** PDF viewers reject pages larger than 200 inches. */
const MAX_PAGE_POINTS = 14_400;

export type Box = { x: number; y: number; width: number; height: number };
export type PageLayout = { pageWidth: number; pageHeight: number; box: Box };

/**
 * Lays out an image of `pixelWidth` × `pixelHeight` (as displayed, after any
 * EXIF rotation). Fixed sizes turn landscape for landscape images, and the
 * image is scaled to fit inside the margins and centered, never stretched.
 */
export function layoutPage(pixelWidth: number, pixelHeight: number, { pageSize, margin }: LayoutOptions): PageLayout {
  const gap = MARGIN_POINTS[margin];
  if (pageSize === "fit") {
    const shrink = Math.min(1, MAX_PAGE_POINTS / (Math.max(pixelWidth, pixelHeight) * POINTS_PER_PIXEL + 2 * gap));
    const width = pixelWidth * POINTS_PER_PIXEL * shrink;
    const height = pixelHeight * POINTS_PER_PIXEL * shrink;
    return { pageWidth: width + 2 * gap, pageHeight: height + 2 * gap, box: { x: gap, y: gap, width, height } };
  }
  const paper = PAGE_SIZES[pageSize];
  const landscape = pixelWidth > pixelHeight;
  const pageWidth = landscape ? paper.height : paper.width;
  const pageHeight = landscape ? paper.width : paper.height;
  const scale = Math.min((pageWidth - 2 * gap) / pixelWidth, (pageHeight - 2 * gap) / pixelHeight);
  const width = pixelWidth * scale;
  const height = pixelHeight * scale;
  return {
    pageWidth,
    pageHeight,
    box: { x: (pageWidth - width) / 2, y: (pageHeight - height) / 2, width, height },
  };
}
