"use client";

import { useEffect, useId, useRef, type KeyboardEvent, type PointerEvent } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ScanFace } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EYES_DOWN_HEAD, type HeadCheck } from "../utils/auto-fit";
import type { PhotoImage } from "../utils/background";
import { cropRect, MAX_ZOOM, MIN_ZOOM, type Crop, type PhotoSpec } from "../utils/photo-specs";

type CropFrameProps = {
  image: PhotoImage;
  spec: PhotoSpec;
  aspect: number;
  crop: Crop;
  onChange: (crop: Crop) => void;
  /** Re-run automatic fitting; omitted when no face was found. */
  onRefit?: () => void;
  headCheck: HeadCheck | null;
};

const MOVE_STEP = 0.02;
const ZOOM_STEP = 0.1;

const HEAD_MESSAGES: Record<HeadCheck, { text: string; tone: string }> = {
  ok: { text: "Head size looks right", tone: "bg-success-subtle text-success" },
  "too-small": { text: "Head too small: drag the slider right", tone: "bg-warning-subtle text-warning" },
  "too-large": { text: "Head too large: drag the slider left", tone: "bg-warning-subtle text-warning" },
};

const mid = ([low, high]: readonly [number, number]) => (low + high) / 2;

/** Guide shapes for the spec, as fractions of the frame. */
function guideFor(spec: PhotoSpec, aspect: number) {
  const head = mid(spec.headRatio);
  const eyesFromTop = 1 - mid(spec.eyeLine);
  const crown = eyesFromTop - EYES_DOWN_HEAD * head;
  return {
    oval: { top: crown, height: head, width: Math.min(0.9, (head * 0.74) / aspect) },
    eyes: { top: 1 - spec.eyeLine[1], height: spec.eyeLine[1] - spec.eyeLine[0] },
  };
}

const pct = (value: number) => `${(value * 100).toFixed(2)}%`;

/**
 * Frame the photo by dragging, with the head size slider, or with the arrow
 * buttons and keys. The guide is drawn over the preview, not into the photo.
 */
export function CropFrame({ image, spec, aspect, crop, onChange, onRefit, headCheck }: CropFrameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ x: number; y: number; crop: Crop } | null>(null);
  const sliderId = useId();

  // Imperative canvas drawing is the one thing an effect is for here.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const width = 480;
    canvas.width = width;
    canvas.height = Math.round(width / aspect);
    const rect = cropRect(image, aspect, crop);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, rect.x, rect.y, rect.width, rect.height, 0, 0, canvas.width, canvas.height);
  }, [image, aspect, crop]);

  const clamp = (next: Crop) => onChange(cropRect(image, aspect, next).crop);
  const move = (dx: number, dy: number) => clamp({ ...crop, offsetX: crop.offsetX + dx, offsetY: crop.offsetY + dy });
  const setZoom = (value: number) => clamp({ ...crop, zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value)) });

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x: event.clientX, y: event.clientY, crop };
  };
  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const box = event.currentTarget.getBoundingClientRect();
    const rect = cropRect(image, aspect, drag.crop);
    // Dragging the photo right moves the frame left over the source.
    const dx = (-(event.clientX - drag.x) * (rect.width / box.width)) / image.width;
    const dy = (-(event.clientY - drag.y) * (rect.height / box.height)) / image.height;
    clamp({ ...drag.crop, offsetX: drag.crop.offsetX + dx, offsetY: drag.crop.offsetY + dy });
  };
  const endDrag = () => {
    dragRef.current = null;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLCanvasElement>) => {
    const step = event.shiftKey ? MOVE_STEP * 4 : MOVE_STEP;
    const actions: Record<string, () => void> = {
      ArrowLeft: () => move(step, 0),
      ArrowRight: () => move(-step, 0),
      ArrowUp: () => move(0, step),
      ArrowDown: () => move(0, -step),
      "+": () => setZoom(crop.zoom + ZOOM_STEP),
      "=": () => setZoom(crop.zoom + ZOOM_STEP),
      "-": () => setZoom(crop.zoom - ZOOM_STEP),
    };
    const action = actions[event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  };

  const guide = guideFor(spec, aspect);
  const status = headCheck ? HEAD_MESSAGES[headCheck] : null;

  return (
    <div className="grid justify-items-center gap-3">
      <div className="relative w-full max-w-[280px]" style={{ aspectRatio: aspect }}>
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="img"
          aria-label="Photo framing preview. Drag, or use arrow keys to move and plus or minus to change the head size."
          className="size-full cursor-grab touch-none rounded-sm border border-border bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onKeyDown={onKeyDown}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-sm">
          {/* Where the eyes should be. */}
          <div
            className="absolute inset-x-0 border-y border-dashed border-white/70 bg-white/10"
            style={{ top: pct(guide.eyes.top), height: pct(guide.eyes.height) }}
          />
          {/* Crown to chin. */}
          <div
            className="absolute left-1/2 -translate-x-1/2 rounded-[50%] border-2 border-dashed border-white/90 shadow-[0_0_0_1px_rgba(0,0,0,0.3)]"
            style={{ top: pct(guide.oval.top), height: pct(guide.oval.height), width: pct(guide.oval.width) }}
          />
        </div>
      </div>
      {status ? (
        <p className={`m-0 rounded-full px-3 py-1 text-body-sm font-medium ${status.tone}`} role="status">
          {status.text}
        </p>
      ) : null}
      <label htmlFor={sliderId} className="grid w-full max-w-[280px] gap-1">
        <span className="flex justify-between text-body-sm font-medium">
          Head size <span className="font-mono text-muted-foreground">{Math.round(crop.zoom * 100)}%</span>
        </span>
        <input
          id={sliderId}
          type="range"
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={0.01}
          value={crop.zoom}
          aria-label="Head size"
          aria-valuetext={`${Math.round(crop.zoom * 100)}%`}
          onChange={(event) => setZoom(Number(event.target.value))}
          className="w-full accent-primary"
        />
      </label>
      <div className="flex flex-wrap justify-center gap-1.5" role="group" aria-label="Move photo">
        <Button variant="outline" size="icon" onClick={() => move(MOVE_STEP, 0)} aria-label="Move photo left">
          <ArrowLeft aria-hidden="true" strokeWidth={1.75} />
        </Button>
        <Button variant="outline" size="icon" onClick={() => move(-MOVE_STEP, 0)} aria-label="Move photo right">
          <ArrowRight aria-hidden="true" strokeWidth={1.75} />
        </Button>
        <Button variant="outline" size="icon" onClick={() => move(0, MOVE_STEP)} aria-label="Move photo up">
          <ArrowUp aria-hidden="true" strokeWidth={1.75} />
        </Button>
        <Button variant="outline" size="icon" onClick={() => move(0, -MOVE_STEP)} aria-label="Move photo down">
          <ArrowDown aria-hidden="true" strokeWidth={1.75} />
        </Button>
        {onRefit ? (
          <Button variant="outline" size="sm" onClick={onRefit} className="h-9">
            <ScanFace aria-hidden="true" strokeWidth={1.75} />
            Auto-fit head
          </Button>
        ) : null}
      </div>
    </div>
  );
}
