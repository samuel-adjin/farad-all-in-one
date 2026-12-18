/**
 * Browser-side reorder. Pages are copied into a new document in the chosen
 * order; content streams are not re-encoded, so quality is untouched.
 */

import { loadDocument, loadPdfLib, yieldToBrowser } from "@/features/pdf-tools/shared/utils/pdf-document";
import type { PageOrder } from "./page-order";

export class ReorderError extends Error {
  constructor(readonly code: "encrypted" | "unreadable" | "aborted") {
    super(code);
    this.name = "ReorderError";
  }
}

export type ReorderProgress = { pagesDone: number; pagesTotal: number };

type ReorderOptions = {
  signal?: AbortSignal;
  onProgress?: (progress: ReorderProgress) => void;
};

export async function reorderPdf(
  source: ArrayBuffer,
  order: PageOrder,
  { signal, onProgress }: ReorderOptions = {},
): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const throwIfAborted = () => {
    if (signal?.aborted) throw new ReorderError("aborted");
  };
  throwIfAborted();

  const loaded = await loadDocument(source);
  if (loaded.status !== "ready") throw new ReorderError(loaded.status);
  const pageCount = loaded.doc.getPageCount();
  // The order must be a permutation of every page: nothing dropped or duplicated.
  const seen = new Set(order);
  if (order.length !== pageCount || seen.size !== pageCount || order.some((i) => i < 0 || i >= pageCount)) {
    throw new ReorderError("unreadable");
  }

  const output = await PDFDocument.create();
  const pagesTotal = order.length;
  let pagesDone = 0;
  for (const index of order) {
    throwIfAborted();
    const [copied] = await output.copyPages(loaded.doc, [index]);
    if (!copied) throw new ReorderError("unreadable");
    output.addPage(copied);
    pagesDone += 1;
    onProgress?.({ pagesDone, pagesTotal });
    await yieldToBrowser();
  }

  throwIfAborted();
  const bytes = await output.save();
  throwIfAborted();
  return bytes;
}
