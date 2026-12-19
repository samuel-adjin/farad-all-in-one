/**
 * Re-reads a finished file the way a reader would, to confirm the redaction
 * held: flattened pages must carry no text at all, and nothing that was
 * searched for may be found anywhere in the document.
 */

import { openStructureDocument } from "@/features/pdf-tools/shared/utils/render-pdf-page";
import { textContains } from "./find-text";
import type { SearchTerm } from "./redactions";

export type VerifyResult =
  | { status: "ok" }
  | { status: "not-removed" }
  | { status: "leftover"; pages: number[] }
  | { status: "unreadable" };

export async function verifyRedactions(
  bytes: Uint8Array,
  flattenedPages: readonly number[],
  terms: readonly SearchTerm[],
): Promise<VerifyResult> {
  let doc;
  try {
    doc = await openStructureDocument(new Blob([bytes.slice().buffer]));
  } catch {
    return { status: "unreadable" };
  }
  try {
    const flattened = new Set(flattenedPages);
    const leftover: number[] = [];
    for (let index = 0; index < doc.pageCount; index++) {
      if (!flattened.has(index) && terms.length === 0) continue;
      const items = (await doc.readPage(index)).textItems.map((item) => item.str);
      if (flattened.has(index) && items.some((text) => text.trim() !== "")) return { status: "not-removed" };
      if (terms.some(({ term, options }) => textContains(items, term, options))) leftover.push(index);
    }
    return leftover.length > 0 ? { status: "leftover", pages: leftover } : { status: "ok" };
  } catch {
    return { status: "unreadable" };
  } finally {
    doc.destroy();
  }
}
