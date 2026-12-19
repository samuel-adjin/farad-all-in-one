/**
 * Stamps signatures and text onto a copy of the PDF with pdf-lib. This draws a
 * picture of a signature; it does not add a certificate-based digital signature.
 */

import { isSideways, uprightPlacement } from "@/features/pdf-tools/shared/utils/coords";
import { unsupportedChars } from "@/features/pdf-tools/shared/utils/font-match";
import { loadDocument, loadPdfLib, yieldToBrowser } from "@/features/pdf-tools/shared/utils/pdf-document";
import type { Placement } from "./placements";

export class SignError extends Error {
  constructor(readonly code: "encrypted" | "unreadable" | "aborted" | "unsupported-image" | "unsupported-text") {
    super(code);
    this.name = "SignError";
  }
}

export type SignProgress = { done: number; total: number };
export type SignatureImage = { file: Blob; format: "png" | "jpg" };

type ApplyOptions = { signal?: AbortSignal; onProgress?: (progress: SignProgress) => void };

/** How far above the bottom of a text box its baseline sits, as a share of the text size. */
const BASELINE_RAISE = 0.2;

export async function applySignatures(
  source: ArrayBuffer,
  placements: readonly Placement[],
  images: ReadonlyMap<string, SignatureImage>,
  { signal, onProgress }: ApplyOptions = {},
): Promise<Uint8Array> {
  const { StandardFonts, degrees, rgb } = await loadPdfLib();
  const throwIfAborted = () => {
    if (signal?.aborted) throw new SignError("aborted");
  };
  throwIfAborted();

  const loaded = await loadDocument(source);
  if (loaded.status !== "ready") throw new SignError(loaded.status);
  const { doc } = loaded;
  const pages = doc.getPages();

  const embedded = new Map<string, Awaited<ReturnType<typeof doc.embedPng>>>();
  const imageFor = async (assetId: string) => {
    const cached = embedded.get(assetId);
    if (cached) return cached;
    const asset = images.get(assetId);
    if (!asset) throw new SignError("unsupported-image");
    const bytes = new Uint8Array(await asset.file.arrayBuffer());
    try {
      const image = asset.format === "png" ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
      embedded.set(assetId, image);
      return image;
    } catch {
      throw new SignError("unsupported-image");
    }
  };
  let font: Awaited<ReturnType<typeof doc.embedFont>> | null = null;

  const total = placements.length;
  let done = 0;
  for (const placement of placements) {
    throwIfAborted();
    const page = pages[placement.pageIndex];
    if (!page) throw new SignError("unreadable");
    const rotate = page.getRotation().angle;
    const { angle, ...box } = uprightPlacement(placement.rect, rotate);

    if (placement.kind === "signature") {
      page.drawImage(await imageFor(placement.assetId), { ...box, rotate: degrees(angle) });
    } else {
      if (unsupportedChars(placement.text).length) throw new SignError("unsupported-text");
      font ??= await doc.embedFont(StandardFonts.Helvetica);
      const size = isSideways(rotate) ? placement.rect.width : placement.rect.height;
      // Lift the baseline along the text's own "up", which turns with the page.
      const radians = (angle * Math.PI) / 180;
      const raise = size * BASELINE_RAISE;
      page.drawText(placement.text, {
        x: box.x - Math.sin(radians) * raise,
        y: box.y + Math.cos(radians) * raise,
        size,
        font,
        color: rgb(0, 0, 0),
        rotate: degrees(angle),
      });
    }
    done += 1;
    onProgress?.({ done, total });
    await yieldToBrowser();
  }

  throwIfAborted();
  const output = await doc.save();
  throwIfAborted();
  return output;
}
