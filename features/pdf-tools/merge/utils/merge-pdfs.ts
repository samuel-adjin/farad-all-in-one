/** Browser-side PDF merging. */

import { loadDocument, loadPdfLib, yieldToBrowser } from "@/features/pdf-tools/shared/utils/pdf-document";

export { inspectPdf, type PdfInspection } from "@/features/pdf-tools/shared/utils/pdf-document";

export class MergeError extends Error {
  constructor(
    readonly code: "encrypted" | "unreadable" | "aborted",
    readonly fileIndex?: number,
  ) {
    super(code);
    this.name = "MergeError";
  }
}

export type MergeProgress = {
  pagesDone: number;
  pagesTotal: number;
  fileIndex: number;
};

/** One output page: which source it comes from and its zero-based index there. */
export type PageSelection = { source: number; page: number };

type MergeOptions = {
  /** Output pages in order. Defaults to every page of every source, in order. */
  pages?: readonly PageSelection[];
  signal?: AbortSignal;
  onProgress?: (progress: MergeProgress) => void;
  title?: string;
};

export async function mergePdfs(
  sources: readonly ArrayBuffer[],
  { pages, signal, onProgress, title }: MergeOptions = {},
): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const throwIfAborted = () => {
    if (signal?.aborted) throw new MergeError("aborted");
  };

  const docs = [];
  for (const [index, bytes] of sources.entries()) {
    throwIfAborted();
    const loaded = await loadDocument(bytes);
    if (loaded.status !== "ready") throw new MergeError(loaded.status, index);
    docs.push(loaded.doc);
  }

  const selection =
    pages ?? docs.flatMap((doc, source) => doc.getPageIndices().map((page) => ({ source, page })));
  const output = await PDFDocument.create();
  if (title) output.setTitle(title);

  let pagesDone = 0;
  for (const { source, page } of selection) {
    throwIfAborted();
    const doc = docs[source];
    if (!doc || page < 0 || page >= doc.getPageCount()) throw new MergeError("unreadable", source);
    const [copied] = await output.copyPages(doc, [page]);
    output.addPage(copied);
    pagesDone += 1;
    onProgress?.({ pagesDone, pagesTotal: selection.length, fileIndex: source });
    await yieldToBrowser();
  }

  throwIfAborted();
  return output.save();
}
