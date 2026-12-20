"use client";

import type { KeyboardEvent } from "react";
import { useDragMove, type Shift } from "@/features/pdf-tools/shared/hooks/use-drag-move";
import type { Rect, Viewport } from "@/features/pdf-tools/shared/utils/coords";
import { placement as placementStyle } from "@/features/pdf-tools/shared/utils/overlay-style";
import { cn } from "@/lib/utils";
import { describePlacement, type Placement } from "../utils/placements";

type PlacedItemProps = {
  placement: Placement;
  viewport: Viewport;
  /** Object URL of the signature image, for signature placements. */
  imageUrl?: string;
  selected: boolean;
  onSelect: () => void;
  onMove: (rect: Rect, message?: string) => void;
  onResize: (factor: number) => void;
  onRemove: () => void;
  /** Edit the words of a text placement: double-click or Enter. */
  onEdit?: () => void;
};

const shifted = (rect: Rect, { dx, dy }: Shift): Rect => ({ ...rect, x: rect.x + dx, y: rect.y + dy });

/**
 * A signature or text line on the page. Drag it, or use the arrow keys to
 * move (Shift for bigger steps), + and − to resize, and Delete to remove.
 */
export function PlacedItem({ placement, viewport, imageUrl, selected, onSelect, onMove, onResize, onRemove, onEdit }: PlacedItemProps) {
  const label = describePlacement(placement);
  const move = useDragMove(viewport, (shift, message) => onMove(shifted(placement.rect, shift), message));
  const shown = move.shift ? shifted(placement.rect, move.shift) : placement.rect;

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (onEdit && event.key === "Enter") {
      event.preventDefault();
      onEdit();
    } else if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onRemove();
    } else if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      onResize(1.1);
    } else if (event.key === "-" || event.key === "_") {
      event.preventDefault();
      onResize(1 / 1.1);
    } else {
      move.nudge(event, `${label} moved.`);
    }
  };

  return (
    <button
      type="button"
      aria-label={`${label}. ${onEdit ? "Enter edits it, arrow" : "Arrow"} keys move it, plus and minus resize it, Delete removes it.`}
      aria-pressed={selected}
      aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight + - Delete"
      onClick={() => {
        if (!move.dragging) onSelect();
      }}
      onDoubleClick={onEdit}
      {...move.handlers}
      onKeyDown={onKeyDown}
      className={cn(
        "absolute grid cursor-move touch-none place-items-center overflow-visible outline-none focus-visible:ring-2 focus-visible:ring-ring",
        selected ? "ring-2 ring-primary" : "ring-1 ring-primary/40 hover:ring-primary",
      )}
      style={{ ...placementStyle(shown, viewport), containerType: "size" }}
    >
      {placement.kind === "signature" ? (
        imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob: URL; next/image cannot optimize it
          <img src={imageUrl} alt="" draggable={false} className="size-full object-fill" />
        ) : null
      ) : (
        <span
          aria-hidden="true"
          className="pointer-events-none whitespace-pre text-black"
          // The box is exactly one line tall, so the text fills its height (cqh) like the PDF output.
          style={{ fontFamily: "Helvetica, Arial, sans-serif", fontSize: "100cqh", lineHeight: 1 }}
        >
          {placement.text}
        </span>
      )}
    </button>
  );
}
