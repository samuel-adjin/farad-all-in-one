"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { pointToPdf, rectToViewport, type Point, type Rect, type Viewport } from "@/features/pdf-tools/shared/utils/coords";
import { cn } from "@/lib/utils";
import type { PageMatch } from "../hooks/use-redact-pdf";
import type { BoxRedaction, Redaction } from "../utils/redactions";

type RedactionLayerProps = {
  viewport: Viewport;
  redactions: readonly Redaction[];
  /** Search matches on this page that aren't redacted yet, outlined as a preview. */
  pendingMatches: readonly PageMatch[];
  selectedId: string | null;
  /** The dragged box, in user space. */
  onDrawBox: (rect: Rect) => void;
  onSelect: (id: string | null) => void;
  /** Moves or resizes a box by a screen-space amount. */
  onAdjustBox: (box: BoxRedaction, change: { dx: number; dy: number; dw: number; dh: number }) => void;
  onDeleteBox: (box: BoxRedaction) => void;
};

/** Arrow keys move a box this many screen units (shift for more). */
const STEP = 4;
const BIG_STEP = 20;
/** Drags smaller than this (screen units) are treated as clicks. */
const MIN_DRAG = 4;

/** Ink shown for marked areas: the colour they will be in the file, not a theme colour. */
const REDACTION_FILL = "#000000";

function rectBetween(a: Point, b: Point) {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
}

/**
 * Shows the page's redactions over the rendered page and turns drags into new
 * boxes. The SVG uses the page's own viewport units, so boxes line up with the
 * render at any display size. Boxes are also buttons, so they can be moved,
 * resized and removed from the keyboard.
 */
export function RedactionLayer({
  viewport,
  redactions,
  pendingMatches,
  selectedId,
  onDrawBox,
  onSelect,
  onAdjustBox,
  onDeleteBox,
}: RedactionLayerProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [draft, setDraft] = useState<{ start: Point; end: Point } | null>(null);
  const { width, height, transform } = viewport;

  const toViewport = (event: PointerEvent): Point | null => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box || box.width === 0 || box.height === 0) return null;
    return {
      x: Math.min(Math.max(((event.clientX - box.left) * width) / box.width, 0), width),
      y: Math.min(Math.max(((event.clientY - box.top) * height) / box.height, 0), height),
    };
  };

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    const point = toViewport(event);
    if (!point) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setDraft({ start: point, end: point });
  };

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!draft) return;
    const point = toViewport(event);
    if (point) setDraft({ ...draft, end: point });
  };

  const finish = () => {
    if (!draft) return;
    const box = rectBetween(draft.start, draft.end);
    setDraft(null);
    if (box.width < MIN_DRAG || box.height < MIN_DRAG) {
      onSelect(null);
      return;
    }
    const a = pointToPdf(box.x, box.y, transform);
    const b = pointToPdf(box.x + box.width, box.y + box.height, transform);
    onDrawBox(rectBetween(a, b));
  };

  const onBoxKey = (box: BoxRedaction) => (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onDeleteBox(box);
      return;
    }
    const step = event.shiftKey ? BIG_STEP : STEP;
    const arrow = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (!arrow) return;
    event.preventDefault();
    const [x, y] = arrow;
    // Alt resizes from the bottom-right corner instead of moving.
    onAdjustBox(box, event.altKey ? { dx: 0, dy: 0, dw: x, dh: y } : { dx: x, dy: y, dw: 0, dh: 0 });
  };

  const draftBox = draft ? rectBetween(draft.start, draft.end) : null;
  const boxes = redactions.filter((r): r is BoxRedaction => r.kind === "box");

  return (
    <div className="absolute inset-0">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="absolute inset-0 size-full cursor-crosshair touch-none select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finish}
        onPointerCancel={() => setDraft(null)}
        aria-hidden="true"
      >
        {redactions
          .filter((r) => r.kind === "match")
          .map((r) => {
            const v = rectToViewport(r.rect, transform);
            return <rect key={r.id} x={v.x} y={v.y} width={v.width} height={v.height} fill={REDACTION_FILL} opacity={0.85} />;
          })}
        {pendingMatches.map((match, index) => {
          const v = rectToViewport(match.rect, transform);
          return (
            <rect
              key={index}
              x={v.x}
              y={v.y}
              width={v.width}
              height={v.height}
              className="fill-primary/15 stroke-primary"
              strokeWidth={1}
              strokeDasharray="3 2"
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
        {draftBox ? (
          <rect
            x={draftBox.x}
            y={draftBox.y}
            width={draftBox.width}
            height={draftBox.height}
            fill={REDACTION_FILL}
            opacity={0.6}
          />
        ) : null}
      </svg>

      {boxes.map((box, index) => {
        const v = rectToViewport(box.rect, transform);
        const selected = selectedId === box.id;
        return (
          <button
            key={box.id}
            type="button"
            data-box-id={box.id}
            aria-label={`Redaction box ${index + 1}. Arrow keys move it, Alt with arrow keys resizes it, Delete removes it.`}
            aria-pressed={selected}
            onClick={() => onSelect(box.id)}
            onFocus={() => onSelect(box.id)}
            onKeyDown={onBoxKey(box)}
            className={cn(
              "absolute outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
              selected && "ring-2 ring-primary ring-offset-1",
            )}
            style={{
              left: `${(v.x / width) * 100}%`,
              top: `${(v.y / height) * 100}%`,
              width: `${(v.width / width) * 100}%`,
              height: `${(v.height / height) * 100}%`,
              backgroundColor: REDACTION_FILL,
              opacity: 0.85,
            }}
          />
        );
      })}
    </div>
  );
}
