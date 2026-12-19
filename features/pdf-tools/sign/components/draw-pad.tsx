"use client";

import { useRef, useState, type PointerEvent } from "react";
import { Eraser } from "lucide-react";
import { Button } from "@/components/ui/button";
import { strokePath, thinStroke } from "@/features/pdf-tools/annotate/utils/ink";
import type { Point } from "@/features/pdf-tools/shared/utils/coords";
import { PAD, PEN_WIDTH } from "../utils/signature-image";

type DrawPadProps = {
  color: string;
  strokes: readonly Point[][];
  onChange: (strokes: Point[][]) => void;
};

/** Pad units between kept points, so long strokes stay light. */
const TOLERANCE = 1.5;

/** A pad to draw a signature with a mouse, pen or finger. Typing is the keyboard alternative. */
export function DrawPad({ color, strokes, onChange }: DrawPadProps) {
  const [live, setLive] = useState<Point[] | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const toPad = (event: PointerEvent<SVGSVGElement>): Point | null => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box?.width || !box.height) return null;
    return { x: ((event.clientX - box.left) / box.width) * PAD.width, y: ((event.clientY - box.top) / box.height) * PAD.height };
  };

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    const point = toPad(event);
    if (!point) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setLive([point]);
  };

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!live) return;
    const point = toPad(event);
    if (point) setLive([...live, point]);
  };

  const finish = () => {
    if (live) onChange([...strokes, thinStroke(live, TOLERANCE)]);
    setLive(null);
  };

  const shown = live ? [...strokes, live] : strokes;

  return (
    <div className="grid gap-2">
      {/* Always paper-white, even in dark mode: the ink colours are chosen for a white page. */}
      <div className="relative rounded-md border border-input bg-white">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${PAD.width} ${PAD.height}`}
          role="img"
          aria-label={strokes.length ? "Your drawn signature" : "Empty signature pad. Draw with a mouse, pen or finger."}
          className="block aspect-[3/1] w-full cursor-crosshair touch-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={finish}
          onPointerCancel={() => setLive(null)}
        >
          <line x1="40" x2={PAD.width - 40} y1="150" y2="150" stroke="#d4d4d8" strokeWidth="1.5" strokeDasharray="6 6" />
          {shown.map((stroke, index) => (
            <path
              key={index}
              d={strokePath(stroke)}
              fill="none"
              stroke={color}
              strokeWidth={PEN_WIDTH}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </svg>
        {shown.length === 0 ? (
          <span className="pointer-events-none absolute inset-x-0 top-1/3 text-center text-body-sm text-zinc-500" aria-hidden="true">
            Sign here
          </span>
        ) : null}
      </div>
      <div className="flex justify-between gap-2">
        <span className="text-caption leading-[18px] text-muted-foreground">No mouse? Use the Type tab.</span>
        <Button variant="ghost" size="sm" onClick={() => onChange([])} aria-disabled={strokes.length === 0} disabled={strokes.length === 0}>
          <Eraser aria-hidden="true" strokeWidth={1.75} />
          Clear
        </Button>
      </div>
    </div>
  );
}
