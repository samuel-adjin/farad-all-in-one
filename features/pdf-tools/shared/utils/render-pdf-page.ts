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
  /** Draws a page at `scale` (1 = 72 DPI) and encodes it as JPEG. Size is in PDF points. */
  renderPageJpeg: (
    pageIndex: number,
    scale: number,
    quality: number,
    signal?: AbortSignal,
  ) => Promise<{ jpeg: Blob; width: number; height: number }>;
  destroy: () => void;
};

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
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  try {
    if (type === "image/jpeg") {
      // JPEG has no alpha; transparent areas would otherwise turn black.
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

export async function openRasterDocument(file: Blob): Promise<RasterDocument> {
  const { task, doc } = await openDocument(file);

  return {
    pageCount: doc.numPages,
    async renderPageJpeg(pageIndex, scale, quality, signal) {
      const page = await doc.getPage(pageIndex + 1);
      // The scale-1 viewport already applies the page's rotation, so the output page is upright.
      const base = page.getViewport({ scale: 1 });
      const jpeg = await renderToBlob(page, page.getViewport({ scale }), "image/jpeg", quality, signal);
      return { jpeg, width: base.width, height: base.height };
    },
    destroy() {
      void task.destroy();
    },
  };
}
