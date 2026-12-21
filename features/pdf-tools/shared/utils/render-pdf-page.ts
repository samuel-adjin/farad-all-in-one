/**
 * Renders PDF pages with PDF.js in a Web Worker. The library is imported
 * lazily so it only loads when a user adds files. Rendered pages never leave
 * the browser: they are drawn to an offscreen canvas and exposed as blobs.
 */

import type { PDFPageProxy, PageViewport } from "pdfjs-dist";

export type PreviewDocument = {
  renderPage: (pageIndex: number, width: number, signal?: AbortSignal) => Promise<Blob>;
  destroy: () => void;
};

export type RasterDocument = {
  pageCount: number;
  /** The page's upright size in PDF points (rotation applied). */
  getPageSize: (pageIndex: number) => Promise<{ width: number; height: number }>;
  /** Draws a page at `scale` (1 = 72 DPI) and encodes it as JPEG. Size is in PDF points. */
  renderPageJpeg: (
    pageIndex: number,
    scale: number,
    quality: number,
    signal?: AbortSignal,
  ) => Promise<{ jpeg: Blob; width: number; height: number }>;
  /**
   * Draws a page at `scale`, fills `boxes` (PDF user space) solid black on the
   * pixels, then encodes it as PNG. The boxes are painted before encoding, so
   * nothing under them survives in the image. Size is in PDF points.
   */
  renderPageRedacted: (
    pageIndex: number,
    scale: number,
    boxes: readonly UserRect[],
    signal?: AbortSignal,
  ) => Promise<{ png: Blob; width: number; height: number }>;
  destroy: () => void;
};

/** A rectangle in PDF user space (points, origin bottom-left). */
export type UserRect = { x: number; y: number; width: number; height: number };

type PaintOver = (context: CanvasRenderingContext2D, viewport: PageViewport) => void;

let pdfjsPromise: Promise<typeof import("pdfjs-dist")> | null = null;

function loadPdfJs() {
  pdfjsPromise ??= import("pdfjs-dist").then((pdfjs) => {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
    return pdfjs;
  });
  return pdfjsPromise;
}

async function openDocument(file: Blob) {
  const { getDocument } = await loadPdfJs();
  // PDF.js transfers the buffer to its worker, so it gets its own copy.
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  return { task, doc: await task.promise };
}

async function renderToBlob(
  page: PDFPageProxy,
  viewport: PageViewport,
  type: "image/png" | "image/jpeg",
  quality: number | undefined,
  signal?: AbortSignal,
  paintOver?: PaintOver,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  try {
    if (type === "image/jpeg" || paintOver) {
      // JPEG has no alpha; transparent areas would otherwise turn black. Redacted pages get the same opaque paper.
      const context = canvas.getContext("2d");
      if (context) {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
    }
    const render = page.render({ canvas, viewport });
    const cancel = () => render.cancel();
    signal?.addEventListener("abort", cancel, { once: true });
    try {
      await render.promise;
    } finally {
      signal?.removeEventListener("abort", cancel);
      page.cleanup();
    }
    if (paintOver) {
      const context = canvas.getContext("2d");
      // Never encode a page whose redactions could not be painted.
      if (!context) throw new Error("Canvas is unavailable");
      paintOver(context, viewport);
    }
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
    if (!blob) throw new Error("Page could not be encoded");
    return blob;
  } finally {
    // Release the canvas backing store right away.
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function openPreviewDocument(file: File): Promise<PreviewDocument> {
  const { task, doc } = await openDocument(file);

  return {
    async renderPage(pageIndex, width, signal) {
      const page = await doc.getPage(pageIndex + 1);
      const base = page.getViewport({ scale: 1 });
      const ratio = typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: (width / base.width) * ratio });
      return renderToBlob(page, viewport, "image/png", undefined, signal);
    },
    destroy() {
      void task.destroy();
    },
  };
}

/** A page's raw structure as PDF.js reports it, in PDF user space. */
export type RawPageData = {
  view: readonly [number, number, number, number];
  rotate: number;
  textItems: { str: string; transform: number[]; width: number; fontName: string }[];
  /** Font id to its PostScript name (when known) and generic family. */
  fonts: Record<string, { name?: string; family?: string }>;
  fnArray: number[];
  argsArray: unknown[];
  ops: Readonly<Record<string, number>>;
};

export type StructureDocument = {
  pageCount: number;
  readPage: (pageIndex: number) => Promise<RawPageData>;
  destroy: () => void;
};

function fontName(page: PDFPageProxy, id: string): string | undefined {
  try {
    if (!page.commonObjs.has(id)) return undefined;
    const font: unknown = page.commonObjs.get(id);
    if (font && typeof font === "object" && "name" in font && typeof font.name === "string") return font.name;
  } catch {
    // Font data is optional; the generic family is used instead.
  }
  return undefined;
}

/** Opens a PDF to read text positions and drawing operators, not to render. */
export async function openStructureDocument(file: Blob): Promise<StructureDocument> {
  const pdfjs = await loadPdfJs();
  const { task, doc } = await openDocument(file);

  return {
    pageCount: doc.numPages,
    async readPage(pageIndex) {
      const page = await doc.getPage(pageIndex + 1);
      // The operator list loads the page's fonts, so it comes before font lookups.
      const operators = await page.getOperatorList();
      const content = await page.getTextContent();
      const textItems = content.items.flatMap((item) =>
        "str" in item ? [{ str: item.str, transform: item.transform, width: item.width, fontName: item.fontName }] : [],
      );
      const fonts: RawPageData["fonts"] = {};
      for (const [id, style] of Object.entries(content.styles)) {
        fonts[id] = { name: fontName(page, id), family: style.fontFamily };
      }
      const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = page.view;
      const data: RawPageData = {
        view: [x0, y0, x1, y1],
        rotate: page.rotate,
        textItems,
        fonts,
        fnArray: operators.fnArray,
        argsArray: operators.argsArray,
        ops: pdfjs.OPS,
      };
      page.cleanup();
      return data;
    },
    destroy() {
      void task.destroy();
    },
  };
}

export async function openRasterDocument(file: Blob): Promise<RasterDocument> {
  const { task, doc } = await openDocument(file);

  return {
    pageCount: doc.numPages,
    async getPageSize(pageIndex) {
      const page = await doc.getPage(pageIndex + 1);
      const { width, height } = page.getViewport({ scale: 1 });
      return { width, height };
    },
    async renderPageJpeg(pageIndex, scale, quality, signal) {
      const page = await doc.getPage(pageIndex + 1);
      // The scale-1 viewport already applies the page's rotation, so the output page is upright.
      const base = page.getViewport({ scale: 1 });
      const jpeg = await renderToBlob(page, page.getViewport({ scale }), "image/jpeg", quality, signal);
      return { jpeg, width: base.width, height: base.height };
    },
    async renderPageRedacted(pageIndex, scale, boxes, signal) {
      const page = await doc.getPage(pageIndex + 1);
      const base = page.getViewport({ scale: 1 });
      const png = await renderToBlob(page, page.getViewport({ scale }), "image/png", undefined, signal, (context, viewport) => {
        context.fillStyle = "#000000";
        const toPixels = (x: number, y: number) => {
          const [px, py]: unknown[] = viewport.convertToViewportPoint(x, y);
          return [Number(px), Number(py)] as const;
        };
        for (const box of boxes) {
          const corners = [
            toPixels(box.x, box.y),
            toPixels(box.x + box.width, box.y),
            toPixels(box.x, box.y + box.height),
            toPixels(box.x + box.width, box.y + box.height),
          ];
          const xs = corners.map(([x]) => x);
          const ys = corners.map(([, y]) => y);
          if (![...xs, ...ys].every(Number.isFinite)) throw new Error("Redaction box could not be placed");
          // Round outwards so anti-aliased glyph edges at the border are covered too.
          const left = Math.floor(Math.min(...xs));
          const top = Math.floor(Math.min(...ys));
          context.fillRect(left, top, Math.ceil(Math.max(...xs)) - left, Math.ceil(Math.max(...ys)) - top);
        }
      });
      return { png, width: base.width, height: base.height };
    },
    destroy() {
      void task.destroy();
    },
  };
}
