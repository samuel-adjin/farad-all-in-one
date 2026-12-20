"use client";

import { useId, type KeyboardEvent, type MouseEvent } from "react";
import type { PageGeometry, Viewport } from "@/features/pdf-tools/shared/utils/coords";
import { placement as placementStyle } from "@/features/pdf-tools/shared/utils/overlay-style";
import type { FillSignController } from "../hooks/use-fill-sign";

type TextLayerProps = { fill: FillSignController; geometry: PageGeometry; viewport: Viewport };

/**
 * Click-to-type: in text mode a click on the page opens a box right there.
 * Enter keeps the text, Escape drops it. Keyboard users get an "Add text box"
 * button that appears when tabbed to, which opens a box near the top of the page.
 */
export function TextLayer({ fill, geometry, viewport }: TextLayerProps) {
  const errorId = useId();
  const draft = fill.draft && fill.draft.pageIndex === fill.sign.pageIndex ? fill.draft : null;

  const onPageClick = (event: MouseEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (!box.width || !box.height) return;
    // An open box has already been kept by its blur, which runs before this click.
    // Start the box a little up and left of the pointer, so the text sits on the line clicked.
    const x = ((event.clientX - box.left) / box.width) * viewport.width;
    const y = ((event.clientY - box.top) / box.height) * viewport.height - fill.textSize * 0.8;
    fill.startTextAt(x, Math.max(y, 0), viewport, geometry);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      fill.commitDraft();
    } else if (event.key === "Escape") {
      event.preventDefault();
      fill.cancelDraft();
    }
  };

  return (
    <>
      {fill.textMode ? (
        <>
          {/* Mouse and touch only; the button below is the keyboard way in. */}
          <div aria-hidden="true" data-testid="text-layer" className="absolute inset-0 cursor-text" onClick={onPageClick} />
          <button
            type="button"
            onClick={() => fill.startTextAt(viewport.width * 0.1, viewport.height * 0.1, viewport, geometry)}
            className="sr-only z-10 rounded-md bg-primary px-3 py-1.5 text-body-sm font-medium text-primary-foreground focus-visible:not-sr-only focus-visible:absolute focus-visible:top-2 focus-visible:left-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Add text box
          </button>
        </>
      ) : null}

      {draft ? (
        <div className="absolute z-10" style={{ ...placementStyle(draft.rect, viewport), containerType: "size" }}>
          <input
            // The box only exists because the person just asked to type here, so focus goes straight in.
            autoFocus
            type="text"
            aria-label={draft.id ? "Edit text" : "Text to type on the page"}
            aria-invalid={fill.draftError ? true : undefined}
            aria-describedby={fill.draftError ? errorId : undefined}
            value={draft.text}
            placeholder="Type here"
            maxLength={200}
            onChange={(event) => fill.changeDraft(event.target.value)}
            onKeyDown={onKeyDown}
            onBlur={fill.commitDraft}
            className="block size-full min-w-0 border-0 bg-primary/10 p-0 text-black outline-dashed outline-1 outline-primary placeholder:text-black/40 aria-invalid:outline-destructive"
            style={{ fontFamily: "Helvetica, Arial, sans-serif", fontSize: "100cqh", lineHeight: 1 }}
          />
          {fill.draftError ? (
            <p
              id={errorId}
              role="alert"
              className="absolute top-full left-0 mt-1 w-max max-w-[260px] rounded-md bg-destructive-subtle px-2 py-1 text-body-sm text-destructive shadow-sm"
            >
              {fill.draftError}
            </p>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
