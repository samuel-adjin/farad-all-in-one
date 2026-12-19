import { buildTextRuns, type TextRun } from "@/features/pdf-tools/shared/utils/page-objects";
import { openStructureDocument } from "@/features/pdf-tools/shared/utils/render-pdf-page";

/** The text lines of every page, in PDF user space, for searching the whole document. */
export async function readDocumentText(file: Blob, signal?: AbortSignal): Promise<TextRun[][]> {
  const doc = await openStructureDocument(file);
  try {
    const pages: TextRun[][] = [];
    for (let index = 0; index < doc.pageCount; index++) {
      signal?.throwIfAborted();
      const raw = await doc.readPage(index);
      pages.push(buildTextRuns(raw.textItems, (id) => raw.fonts[id] ?? {}, index));
    }
    return pages;
  } finally {
    doc.destroy();
  }
}
