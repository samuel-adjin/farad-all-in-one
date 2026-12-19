/**
 * Writes edits into a copy of the PDF with pdf-lib. Replaced text and images
 * are covered, not deleted: the original content stays in the file.
 */

import { loadDocument, loadPdfLib, yieldToBrowser } from "@/features/pdf-tools/shared/utils/pdf-document";
import { uprightPlacement, type Rect } from "@/features/pdf-tools/shared/utils/coords";
import { hexToRgb01 } from "./color";
import { fitUpright, LINE_HEIGHT, textAddBaseline, type Edit } from "./edits";
import { unsupportedChars, type FontKey } from "@/features/pdf-tools/shared/utils/font-match";
import type { ImageFormat } from "./validate-image";

export class EditError extends Error {
  constructor(readonly code: "encrypted" | "unreadable" | "aborted" | "unsupported-image" | "unsupported-text") {
    super(code);
    this.name = "EditError";
  }
}

export type EditProgress = { done: number; total: number };
export type ImageSource = { file: Blob; format: ImageFormat; width: number; height: number };

type ApplyOptions = { signal?: AbortSignal; onProgress?: (progress: EditProgress) => void };

export async function applyEdits(
  source: ArrayBuffer,
  edits: readonly Edit[],
  images: ReadonlyMap<string, ImageSource>,
  { signal, onProgress }: ApplyOptions = {},
): Promise<Uint8Array> {
  const { StandardFonts, degrees, rgb } = await loadPdfLib();
  const throwIfAborted = () => {
    if (signal?.aborted) throw new EditError("aborted");
  };
  throwIfAborted();

  const loaded = await loadDocument(source);
  if (loaded.status !== "ready") throw new EditError(loaded.status);
  const { doc } = loaded;
  const pages = doc.getPages();

  const fonts = new Map<FontKey, Awaited<ReturnType<typeof doc.embedFont>>>();
  const fontFor = async (key: FontKey) => {
    let font = fonts.get(key);
    if (!font) {
      font = await doc.embedFont(StandardFonts[key]);
      fonts.set(key, font);
    }
    return font;
  };

  const embedded = new Map<string, Awaited<ReturnType<typeof doc.embedPng>>>();
  const imageFor = async (assetId: string) => {
    const cached = embedded.get(assetId);
    if (cached) return cached;
    const asset = images.get(assetId);
    if (!asset) throw new EditError("unsupported-image");
    const bytes = new Uint8Array(await asset.file.arrayBuffer());
    try {
      const image = asset.format === "png" ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
      embedded.set(assetId, image);
      return image;
    } catch {
      throw new EditError("unsupported-image");
    }
  };

  const color = (hex: string) => {
    const { r, g, b } = hexToRgb01(hex);
    return rgb(r, g, b);
  };

  const total = edits.length;
  let done = 0;
  for (const edit of edits) {
    throwIfAborted();
    const page = pages[edit.pageIndex];
    if (!page) throw new EditError("unreadable");
    const cover = (rect: Rect, hex: string) =>
      page.drawRectangle({ ...rect, color: color(hex), borderWidth: 0 });
    const rotate = page.getRotation().angle;
    const draw = (image: Awaited<ReturnType<typeof imageFor>>, rect: Rect) => {
      const { angle, ...placement } = uprightPlacement(rect, rotate);
      page.drawImage(image, { ...placement, rotate: degrees(angle) });
    };

    switch (edit.kind) {
      case "text": {
        if (unsupportedChars(edit.text).length) throw new EditError("unsupported-text");
        cover(edit.cover, edit.coverColor);
        if (edit.text) {
          page.drawText(edit.text, {
            x: edit.baseline.x,
            y: edit.baseline.y,
            size: edit.fontSize,
            font: await fontFor(edit.font),
            color: color(edit.color),
          });
        }
        break;
      }
      case "text-add": {
        if (unsupportedChars(edit.text).length) throw new EditError("unsupported-text");
        const { x, y } = textAddBaseline(edit);
        // pdf-lib starts a new line at each "\n" and steps down by lineHeight.
        page.drawText(edit.text, {
          x,
          y,
          size: edit.fontSize,
          lineHeight: edit.fontSize * LINE_HEIGHT,
          font: await fontFor(edit.font),
          color: color(edit.color),
        });
        break;
      }
      case "image-add": {
        const image = await imageFor(edit.assetId);
        draw(image, edit.rect);
        break;
      }
      case "image-replace": {
        const image = await imageFor(edit.assetId);
        cover(edit.rect, edit.coverColor);
        draw(image, fitUpright(edit.rect, image.width, image.height, rotate));
        break;
      }
      case "image-remove":
        cover(edit.rect, edit.coverColor);
        break;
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
