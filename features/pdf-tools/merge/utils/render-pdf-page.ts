/**
 * Renders page previews with PDF.js in a Web Worker. The library is imported
 * lazily so it only loads when a user adds files. Previews never leave the
 * browser: pages are drawn to an offscreen canvas and exposed as blobs.
 */

export type PreviewDocument = {
  renderPage: (pageIndex: number, width: number, signal?: AbortSignal) => Promise<Blob>;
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

export async function openPreviewDocument(file: File): Promise<PreviewDocument> {
  const { getDocument } = await loadPdfJs();
  // PDF.js transfers the buffer to its worker, so it gets its own copy.
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const doc = await task.promise;

  return {
    async renderPage(pageIndex, width, signal) {
      const page = await doc.getPage(pageIndex + 1);
      const base = page.getViewport({ scale: 1 });
      const ratio = typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: (width / base.width) * ratio });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);

      const render = page.render({ canvas, viewport });
      const cancel = () => render.cancel();
      signal?.addEventListener("abort", cancel, { once: true });
      try {
        await render.promise;
      } finally {
        signal?.removeEventListener("abort", cancel);
        page.cleanup();
      }

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      // Release the canvas backing store right away.
      canvas.width = 0;
      canvas.height = 0;
      if (!blob) throw new Error("Preview could not be encoded");
      return blob;
    },
    destroy() {
      void task.destroy();
    },
  };
}
