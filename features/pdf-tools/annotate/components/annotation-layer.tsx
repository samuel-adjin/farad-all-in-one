"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { MessageSquare } from "lucide-react";
import {
  applyMatrix,
  deltaToPdf,
  pointToPdf,
  rectToViewport,
  type Point,
  type Viewport,
} from "@/features/pdf-tools/shared/utils/coords";
import { cn } from "@/lib/utils";
import type { AnnotateTool } from "../hooks/use-annotate-pdf";
import type { Annotation, NoteAnnotation } from "../utils/annotations";
import { NOTE_SIZE } from "../utils/apply-annotations";
import { rectBetween } from "../utils/highlight";
import { strokePath } from "../utils/ink";

type Draft = { kind: "box"; start: Point; end: Point } | { kind: "stroke"; points: Point[] } | null;

type AnnotationLayerProps = {
  viewport: Viewport;
  annotations: readonly Annotation[];
  tool: AnnotateTool;
  highlightColor: string;
  penColor: string;
  penWidth: number;
  selectedId: string | null;
  /** Drag corners, in user space. */
  onHighlight: (start: Point, end: Point) => void;
  /** Stroke points, in user space. */
  onStroke: (points: Point[]) => void;
  /** A point in user space; null means "the middle of the page" (keyboard). */
  onPlaceNote: (point: Point | null) => void;
  onSelectNote: (id: string) => void;
  onNudgeNote: (note: NoteAnnotation, dx: number, dy: number) => void;
  onDeleteNote: (note: NoteAnnotation) => void;
};

/** Arrow keys move a comment this many screen units (shift for more). */
const NUDGE = 4;
const BIG_NUDGE = 20;

/**
 * Draws the page's annotations over the rendered page and turns pointer
 * input into new ones. The SVG uses the page's own viewport units, so
 * shapes line up with the render at any display size.
 */
export function AnnotationLayer({
  viewport,
  annotations,
  tool,
  highlightColor,
  penColor,
  penWidth,
  selectedId,
  onHighlight,
  onStroke,
  onPlaceNote,
  onSelectNote,
  onNudgeNote,
  onDeleteNote,
}: AnnotationLayerProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [draft, setDraft] = useState<Draft>(null);
  const { width, height, transform } = viewport;

  /** Converts a pointer position to viewport units. */
  const toViewport = (event: PointerEvent): Point | null => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box || box.width === 0 || box.height === 0) return null;
    return {
      x: Math.min(Math.max(((event.clientX - box.left) * width) / box.width, 0), width),
      y: Math.min(Math.max(((event.clientY - box.top) * height) / box.height, 0), height),
    };
  };
  const toPdf = (p: Point) => pointToPdf(p.x, p.y, transform);

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    const point = toViewport(event);
    if (!point) return;
    event.preventDefault();
    if (tool === "note") {
      onPlaceNote(toPdf(point));
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    setDraft(tool === "highlight" ? { kind: "box", start: point, end: point } : { kind: "stroke", points: [point] });
  };

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!draft) return;
    const point = toViewport(event);
    if (!point) return;
    setDraft(draft.kind === "box" ? { ...draft, end: point } : { kind: "stroke", points: [...draft.points, point] });
  };

  const finish = () => {
    if (draft?.kind === "box") onHighlight(toPdf(draft.start), toPdf(draft.end));
    if (draft?.kind === "stroke") onStroke(draft.points.map(toPdf));
    setDraft(null);
  };

  const onSurfaceKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || tool !== "note") return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onPlaceNote(null);
    }
  };

  const onNoteKey = (note: NoteAnnotation) => (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onDeleteNote(note);
      return;
    }
    const step = event.shiftKey ? BIG_NUDGE : NUDGE;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (!move) return;
    event.preventDefault();
    const [dx, dy] = deltaToPdf(move[0], move[1], transform);
    onNudgeNote(note, dx, dy);
  };

  const box = draft?.kind === "box" ? rectBetween(draft.start, draft.end) : null;
  const notes = annotations.filter((a): a is NoteAnnotation => a.kind === "note");
  // Pen width is in points; the viewport is at scale 1, so it maps 1:1 onto the SVG.
  const scale = Math.hypot(transform[0], transform[1]);

  return (
    <div
      className="absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      tabIndex={0}
      role="group"
      aria-label={
        tool === "note"
          ? "Page. Press Enter to add a comment in the middle, or click where it should go."
          : tool === "highlight"
            ? "Page. Drag over text to highlight it."
            : "Page. Drag to draw."
      }
      onKeyDown={onSurfaceKey}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className={cn("absolute inset-0 size-full touch-none select-none", tool === "note" ? "cursor-copy" : "cursor-crosshair")}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finish}
        onPointerCancel={() => setDraft(null)}
        aria-hidden="true"
      >
        {annotations.map((annotation) => {
          if (annotation.kind === "highlight") {
            return (
              <g key={annotation.id} style={{ mixBlendMode: "multiply" }} opacity={0.55}>
                {annotation.quads.map((quad, index) => {
                  const r = rectToViewport(quad, transform);
                  return <rect key={index} x={r.x} y={r.y} width={r.width} height={r.height} fill={annotation.color} />;
                })}
              </g>
            );
          }
          if (annotation.kind === "ink") {
            return annotation.strokes.map((stroke, index) => (
              <path
                key={`${annotation.id}-${index}`}
                d={strokePath(stroke.map((p) => {
                  const [x, y] = applyMatrix(transform, p.x, p.y);
                  return { x, y };
                }))}
                fill="none"
                stroke={annotation.color}
                strokeWidth={annotation.width * scale}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ));
          }
          return null;
        })}
        {box ? (
          <rect x={box.x} y={box.y} width={box.width} height={box.height} fill={highlightColor} opacity={0.35} stroke={highlightColor} />
        ) : null}
        {draft?.kind === "stroke" ? (
          <path
            d={strokePath(draft.points)}
            fill="none"
            stroke={penColor}
            strokeWidth={penWidth * scale}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
      </svg>

      {notes.map((note) => {
        const [x, y] = applyMatrix(transform, note.point.x, note.point.y);
        const label = note.text.trim() ? `Comment: ${note.text.trim().slice(0, 60)}` : "Empty comment";
        return (
          <button
            key={note.id}
            type="button"
            aria-label={`${label}. Arrow keys move it, Delete removes it.`}
            aria-pressed={selectedId === note.id}
            onClick={() => onSelectNote(note.id)}
            onKeyDown={onNoteKey(note)}
            className={cn(
              "absolute grid place-items-center rounded-sm border border-foreground/40 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selectedId === note.id && "ring-2 ring-primary",
            )}
            style={{
              left: `${(x / width) * 100}%`,
              top: `${(y / height) * 100}%`,
              width: `${(NOTE_SIZE / width) * 100}%`,
              minWidth: 24,
              aspectRatio: "1",
              backgroundColor: note.color,
              color: "#1a1a1a",
            }}
          >
            <MessageSquare className="size-3.5" aria-hidden="true" strokeWidth={2} />
          </button>
        );
      })}
    </div>
  );
}
