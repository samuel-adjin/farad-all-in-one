/** Browser-side PDF splitting: one output document per group of pages. */

import { loadDocument, loadPdfLib, yieldToBrowser } from "@/features/pdf-tools/shared/utils/pdf-document";

export class SplitError extends Error {
  constructor(readonly code: "encrypted" | "unreadable" | "aborted") {
    super(code);
    this.name = "SplitError";
  }
}

export type SplitProgress = { pagesDone: number; pagesTotal: number; partIndex: number };

type SplitOptions = {
  signal?: AbortSignal;
  onProgress?: (progress: SplitProgress) => void;
};

/**
 * @param groups zero-based page indexes for each output file, in order.
 */
export async function splitPdf(
  source: ArrayBuffer,
  groups: readonly (readonly number[])[],
  { signal, onProgress }: SplitOptions = {},
): Promise<Uint8Array[]> {
  const { PDFDocument } = await loadPdfLib();
  const throwIfAborted = () => {
    if (signal?.aborted) throw new SplitError("aborted");
  };

  const loaded = await loadDocument(source);
  if (loaded.status !== "ready") throw new SplitError(loaded.status);
  const doc = loaded.doc;
  const pageCount = doc.getPageCount();
  const title = doc.getTitle();

  const pagesTotal = groups.reduce((sum, group) => sum + group.length, 0);
  let pagesDone = 0;
  const outputs: Uint8Array[] = [];

  for (const [partIndex, group] of groups.entries()) {
    throwIfAborted();
    if (group.length === 0 || group.some((page) => page < 0 || page >= pageCount)) {
      throw new SplitError("unreadable");
    }
    const output = await PDFDocument.create();
    if (title) output.setTitle(title);
    for (const page of group) {
      throwIfAborted();
      const [copied] = await output.copyPages(doc, [page]);
      output.addPage(copied);
      pagesDone += 1;
      onProgress?.({ pagesDone, pagesTotal, partIndex });
      await yieldToBrowser();
    }
    outputs.push(await output.save());
  }

  throwIfAborted();
  return outputs;
}
