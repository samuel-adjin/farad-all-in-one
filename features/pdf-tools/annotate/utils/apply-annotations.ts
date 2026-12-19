/**
 * Writes annotations into a copy of the PDF as standard PDF annotations
 * (/Highlight, /Text with a /Popup, /Ink). They stay editable in other PDF
 * readers. Page content and existing annotations are left untouched.
 *
 * Each annotation carries its own appearance stream (/AP) so it looks the
 * same in viewers that don't draw annotations themselves.
 */

import type { PDFContext, PDFDict, PDFRef } from "pdf-lib";
import type { Rect } from "@/features/pdf-tools/shared/utils/coords";
import { loadDocument, loadPdfLib, yieldToBrowser } from "@/features/pdf-tools/shared/utils/pdf-document";
import { hexToRgb, type Annotation, type HighlightAnnotation, type InkAnnotation, type NoteAnnotation } from "./annotations";
import { strokesBounds } from "./ink";

export class AnnotateError extends Error {
  constructor(readonly code: "encrypted" | "unreadable" | "aborted") {
    super(code);
    this.name = "AnnotateError";
  }
}

export type AnnotateProgress = { done: number; total: number };
type ApplyOptions = { signal?: AbortSignal; onProgress?: (progress: AnnotateProgress) => void; now?: Date };

/** Annotation flags: 4 = Print, 8 = NoZoom, 16 = NoRotate. */
const PRINT = 4;
const NOTE_FLAGS = PRINT | 8 | 16;
/** Side of the sticky-note icon, in points. */
export const NOTE_SIZE = 20;
const POPUP_WIDTH = 220;
const POPUP_HEIGHT = 120;

const n = (value: number) => Number(value.toFixed(3));
const rectArray = ({ x, y, width, height }: Rect) => [n(x), n(y), n(x + width), n(y + height)];
const rgb = (hex: string) => hexToRgb(hex).map(n).join(" ");

type Lib = Awaited<ReturnType<typeof loadPdfLib>>;
/** pdf-lib does not export its LiteralObject type, so take it from the method that accepts one. */
type StreamDict = NonNullable<Parameters<PDFContext["flateStream"]>[1]>;

export function noteRect({ point }: Pick<NoteAnnotation, "point">): Rect {
  return { x: point.x, y: point.y - NOTE_SIZE, width: NOTE_SIZE, height: NOTE_SIZE };
}

function bounds(rects: readonly Rect[]): Rect {
  const x = Math.min(...rects.map((r) => r.x));
  const y = Math.min(...rects.map((r) => r.y));
  const right = Math.max(...rects.map((r) => r.x + r.width));
  const top = Math.max(...rects.map((r) => r.y + r.height));
  return { x, y, width: right - x, height: top - y };
}

/** A form XObject whose BBox equals the annotation's /Rect, so its content can use page coordinates. */
function appearance(context: PDFContext, box: Rect, content: string, resources?: StreamDict): PDFRef {
  const stream = context.flateStream(content, {
    Type: "XObject",
    Subtype: "Form",
    BBox: rectArray(box),
    ...(resources ? { Resources: resources } : {}),
  });
  return context.register(stream);
}

function common(lib: Lib, annotation: Annotation, box: Rect, date: Date) {
  return {
    Type: "Annot",
    Rect: rectArray(box),
    C: hexToRgb(annotation.color).map(n),
    NM: lib.PDFString.of(annotation.id),
    M: lib.PDFString.fromDate(date),
    F: PRINT,
  };
}

function highlightDict(lib: Lib, context: PDFContext, annotation: HighlightAnnotation, date: Date): PDFDict {
  const box = bounds(annotation.quads);
  // QuadPoints order is upper-left, upper-right, lower-left, lower-right, which is what Acrobat expects.
  const quadPoints = annotation.quads.flatMap(({ x, y, width, height }) =>
    [x, y + height, x + width, y + height, x, y, x + width, y].map(n),
  );
  const fill = annotation.quads.map(({ x, y, width, height }) => `${n(x)} ${n(y)} ${n(width)} ${n(height)} re`).join("\n");
  const ap = appearance(context, box, `/GS0 gs\n${rgb(annotation.color)} rg\n${fill}\nf`, {
    ExtGState: { GS0: { Type: "ExtGState", BM: "Multiply" } },
  });
  return context.obj({
    ...common(lib, annotation, box, date),
    Subtype: "Highlight",
    QuadPoints: quadPoints,
    ...(annotation.text ? { Contents: lib.PDFHexString.fromText(annotation.text) } : {}),
    AP: { N: ap },
  });
}

function inkDict(lib: Lib, context: PDFContext, annotation: InkAnnotation, date: Date): PDFDict {
  const box = strokesBounds(annotation.strokes, annotation.width / 2 + 1);
  const paths = annotation.strokes
    .map((stroke) => {
      const [first, ...rest] = stroke;
      if (!first) return "";
      // A single point is drawn as a zero-length line, which round caps turn into a dot.
      const tail = rest.length ? rest : [first];
      return `${n(first.x)} ${n(first.y)} m\n${tail.map((p) => `${n(p.x)} ${n(p.y)} l`).join("\n")}`;
    })
    .join("\n");
  const ap = appearance(context, box, `${rgb(annotation.color)} RG\n${n(annotation.width)} w\n1 J\n1 j\n${paths}\nS`);
  return context.obj({
    ...common(lib, annotation, box, date),
    Subtype: "Ink",
    InkList: annotation.strokes.map((stroke) => stroke.flatMap((p) => [n(p.x), n(p.y)])),
    BS: { W: n(annotation.width), S: "S" },
    AP: { N: ap },
  });
}

function noteDicts(lib: Lib, context: PDFContext, annotation: NoteAnnotation, date: Date) {
  const box = noteRect(annotation);
  const { x, y, width, height } = box;
  // A folded-corner note with three text lines, drawn with the note colour.
  const ap = appearance(
    context,
    box,
    [
      `${rgb(annotation.color)} rg 0.2 0.2 0.2 RG 0.8 w`,
      `${n(x + 1)} ${n(y + 1)} m ${n(x + width - 6)} ${n(y + 1)} l ${n(x + width - 1)} ${n(y + 6)} l ${n(x + width - 1)} ${n(y + height - 1)} l ${n(x + 1)} ${n(y + height - 1)} l h B`,
      ...[0.7, 0.5, 0.3].map((t) => `${n(x + 4)} ${n(y + height * t)} m ${n(x + width - 4)} ${n(y + height * t)} l S`),
    ].join("\n"),
  );
  const noteRef = context.nextRef();
  const popupRef = context.nextRef();
  const popup = context.obj({
    Type: "Annot",
    Subtype: "Popup",
    Rect: rectArray({ x: x + width + 4, y: y + height - POPUP_HEIGHT, width: POPUP_WIDTH, height: POPUP_HEIGHT }),
    Parent: noteRef,
    Open: false,
  });
  const note = context.obj({
    ...common(lib, annotation, box, date),
    F: NOTE_FLAGS,
    Subtype: "Text",
    Name: "Comment",
    Contents: lib.PDFHexString.fromText(annotation.text),
    Open: false,
    Popup: popupRef,
    AP: { N: ap },
  });
  context.assign(noteRef, note);
  context.assign(popupRef, popup);
  return [noteRef, popupRef];
}

export async function applyAnnotations(
  source: ArrayBuffer,
  annotations: readonly Annotation[],
  { signal, onProgress, now = new Date() }: ApplyOptions = {},
): Promise<Uint8Array> {
  const lib = await loadPdfLib();
  const throwIfAborted = () => {
    if (signal?.aborted) throw new AnnotateError("aborted");
  };
  throwIfAborted();

  const loaded = await loadDocument(source);
  if (loaded.status !== "ready") throw new AnnotateError(loaded.status);
  const { doc } = loaded;
  const { context } = doc;
  const pages = doc.getPages();

  const total = annotations.length;
  let done = 0;
  for (const annotation of annotations) {
    throwIfAborted();
    const page = pages[annotation.pageIndex];
    if (!page) throw new AnnotateError("unreadable");
    switch (annotation.kind) {
      case "highlight":
        page.node.addAnnot(context.register(highlightDict(lib, context, annotation, now)));
        break;
      case "ink":
        page.node.addAnnot(context.register(inkDict(lib, context, annotation, now)));
        break;
      case "note":
        for (const ref of noteDicts(lib, context, annotation, now)) page.node.addAnnot(ref);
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
