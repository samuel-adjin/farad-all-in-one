"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { deltaToPdf, type Viewport } from "@/features/pdf-tools/shared/utils/coords";

/** A movement in user space. */
export type Shift = { dx: number; dy: number };

const KEY_STEPS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/**
 * Moves an overlay by dragging, or with the arrow keys (Shift for bigger
 * steps). `shift` is the live drag offset; `onMove` fires once a drag or key
 * press has finished.
 */
export function useDragMove(viewport: Viewport, onMove: (shift: Shift, message?: string) => void) {
  const [shift, setShift] = useState<Shift | null>(null);
  const drag = useRef<{ x: number; y: number; scale: number; moved: boolean } | null>(null);

  const toPdf = (dx: number, dy: number): Shift => {
    const [px, py] = deltaToPdf(dx, dy, viewport.transform);
    return { dx: px, dy: py };
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    const page = event.currentTarget.parentElement?.getBoundingClientRect();
    if (!page?.width) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, scale: page.width / viewport.width, moved: false };
  };

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const state = drag.current;
    if (!state) return;
    const dx = (event.clientX - state.x) / state.scale;
    const dy = (event.clientY - state.y) / state.scale;
    if (!state.moved && Math.hypot(dx, dy) < 2) return;
    state.moved = true;
    setShift(toPdf(dx, dy));
  };

  const onPointerUp = () => {
    const moved = drag.current?.moved;
    drag.current = null;
    if (moved && shift) onMove(shift);
    setShift(null);
  };

  const onPointerCancel = () => {
    drag.current = null;
    setShift(null);
  };

  /** Handles an arrow key; returns false for any other key. */
  const nudge = (event: KeyboardEvent<HTMLElement>, message: string): boolean => {
    const step = KEY_STEPS[event.key];
    if (!step) return false;
    event.preventDefault();
    const size = event.shiftKey ? 10 : 1;
    onMove(toPdf(step[0] * size, step[1] * size), message);
    return true;
  };

  return {
    shift,
    /** True while a drag is in progress, so the click that ends it can be ignored. */
    dragging: shift !== null,
    nudge,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel },
  };
}
