"use client";

import type { CSSProperties, KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { useDragMove, type Shift } from "../hooks/use-drag-move";
import { applyMatrix, rectToViewport, type Point, type Rect, type Viewport } from "@/features/pdf-tools/shared/utils/coords";
import { fitUpright } from "../utils/edits";
import { cssFont, type FontKey } from "@/features/pdf-tools/shared/utils/font-match";

/** Positions a user-space rect on the page box as percentages, so no measuring is needed. */
export function placement(rect: Rect, viewport: Viewport): CSSProperties {
  const box = rectToViewport(rect, viewport.transform);
  return {
    left: `${(box.x / viewport.width) * 100}%`,
    top: `${(box.y / viewport.height) * 100}%`,
    width: `${(box.width / viewport.width) * 100}%`,
    height: `${(box.height / viewport.height) * 100}%`,
  };
}

/** Font size relative to the page box width (a container query unit), matching any zoom. */
export function fontStyle(font: FontKey, fontSize: number, viewport: Viewport): CSSProperties {
  return { ...cssFont(font), fontSize: `${(fontSize / viewport.width) * 100}cqw`, lineHeight: 1 };
}

/** Positions an overlay's top-left corner at a user-space point. */
export function anchor(point: Point, viewport: Viewport): CSSProperties {
  const [x, y] = applyMatrix(viewport.transform, point.x, point.y);
  return { left: `${(x / viewport.width) * 100}%`, top: `${(y / viewport.height) * 100}%` };
}

const HOTSPOT =
  "absolute cursor-pointer rounded-[2px] outline-none transition-colors hover:bg-primary/10 hover:ring-1 hover:ring-primary focus-visible:ring-2 focus-visible:ring-ring";

type TextPreviewProps = {
  rect: Rect;
  viewport: Viewport;
  text: string;
  font: FontKey;
  fontSize: number;
  color: string;
  coverColor: string;
};

/** What a replaced line will look like: a cover box with the new text on top. */
export function TextPreview({ rect, viewport, text, font, fontSize, color, coverColor }: TextPreviewProps) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute flex items-center overflow-visible whitespace-pre"
      style={{ ...placement(rect, viewport), ...fontStyle(font, fontSize, viewport), color, backgroundColor: coverColor }}
    >
      {text}
    </span>
  );
}

type HotspotProps = {
  rect: Rect;
  viewport: Viewport;
  label: string;
  selected: boolean;
  onSelect: () => void;
};

export function Hotspot({ rect, viewport, label, selected, onSelect }: HotspotProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(HOTSPOT, selected && "bg-primary/10 ring-2 ring-primary")}
      style={placement(rect, viewport)}
    />
  );
}

type ImagePreviewProps = {
  rect: Rect;
  viewport: Viewport;
  rotate: number;
  coverColor: string;
  image?: { url: string; width: number; height: number };
};

/** A covered (and optionally replaced) image, shown upright as it will be drawn. */
export function ImagePreview({ rect, viewport, rotate, coverColor, image }: ImagePreviewProps) {
  return (
    <>
      <span aria-hidden="true" className="pointer-events-none absolute" style={{ ...placement(rect, viewport), backgroundColor: coverColor }} />
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element -- local blob: URL; next/image cannot optimize it
        <img
          src={image.url}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute"
          style={placement(fitUpright(rect, image.width, image.height, rotate), viewport)}
        />
      ) : null}
    </>
  );
}

type AddedImageProps = {
  rect: Rect;
  viewport: Viewport;
  url: string;
  label: string;
  selected: boolean;
  onSelect: () => void;
  /** Called once a drag or key press has finished moving the image. */
  onMove: (rect: Rect, message?: string) => void;
  onRemove: () => void;
};

const shifted = (rect: Rect, { dx, dy }: Shift): Rect => ({ ...rect, x: rect.x + dx, y: rect.y + dy });

/** An added image the user can drag, or move with the arrow keys (Shift for bigger steps). */
export function AddedImage({ rect, viewport, url, label, selected, onSelect, onMove, onRemove }: AddedImageProps) {
  const move = useDragMove(viewport, (shift, message) => onMove(shifted(rect, shift), message));
  const shown = move.shift ? shifted(rect, move.shift) : rect;

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onRemove();
      return;
    }
    move.nudge(event, "Image moved.");
  };

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Delete"
      onClick={() => {
        if (!move.dragging) onSelect();
      }}
      {...move.handlers}
      onKeyDown={onKeyDown}
      className={cn(
        "absolute cursor-move touch-none outline-none focus-visible:ring-2 focus-visible:ring-ring",
        selected ? "ring-2 ring-primary" : "hover:ring-1 hover:ring-primary",
      )}
      style={placement(shown, viewport)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- local blob: URL; next/image cannot optimize it */}
      <img src={url} alt="" draggable={false} className="size-full" />
    </button>
  );
}
