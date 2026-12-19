"use client";

import type { KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import type { Viewport } from "@/features/pdf-tools/shared/utils/coords";
import { unsupportedChars } from "@/features/pdf-tools/shared/utils/font-match";
import type { TextRun } from "@/features/pdf-tools/shared/utils/page-objects";
import { fontStyle, placement } from "./page-overlays";
import { ColorControl, FontSizeControl, UnsupportedCharsAlert } from "./text-style-controls";

export type TextDraft = { text: string; fontSize: number; color: string };

type TextEditorProps = {
  run: TextRun;
  viewport: Viewport;
  draft: TextDraft;
  onChange: (draft: TextDraft) => void;
  onApply: () => void;
  onCancel: () => void;
};

/** The inline field placed over the line being edited. Enter applies, Escape cancels. */
export function InlineTextField({ run, viewport, draft, onChange, onApply, onCancel }: TextEditorProps) {
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onApply();
    } else if (event.key === "Escape") {
      event.preventDefault();
      onCancel();
    }
  };
  const box = placement(run.rect, viewport);

  return (
    <input
      // Focus moves here because the user just chose this line to edit.
      autoFocus
      aria-label={`Replacement for “${run.text}”`}
      value={draft.text}
      onChange={(event) => onChange({ ...draft, text: event.target.value })}
      onKeyDown={onKeyDown}
      className="absolute z-10 min-w-[4ch] rounded-[2px] border-0 bg-white p-0 shadow-[0_0_0_2px_var(--primary)] outline-none"
      style={{
        ...box,
        // Grow with the text, but never narrower than the original line.
        width: `max(${box.width}, ${draft.text.length + 1}ch)`,
        ...fontStyle(run.font, draft.fontSize, viewport),
        color: draft.color,
      }}
    />
  );
}

type TextControlsProps = {
  draft: TextDraft;
  edited: boolean;
  onChange: (draft: TextDraft) => void;
  onApply: () => void;
  onCancel: () => void;
  onRestore: () => void;
};

export function TextControls({ draft, edited, onChange, onApply, onCancel, onRestore }: TextControlsProps) {
  const unsupported = unsupportedChars(draft.text);

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-body-sm font-medium">Edit text</span>
        <FontSizeControl fontSize={draft.fontSize} onChange={(fontSize) => onChange({ ...draft, fontSize })} />
        <ColorControl color={draft.color} onChange={(color) => onChange({ ...draft, color })} />
        <div className="ms-auto flex flex-wrap gap-2">
          {edited ? (
            <Button variant="ghost" size="sm" onClick={onRestore}>
              Restore original
            </Button>
          ) : null}
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button size="sm" onClick={onApply} aria-disabled={unsupported.length > 0}>
            Apply
          </Button>
        </div>
      </div>
      <UnsupportedCharsAlert chars={unsupported} />
    </div>
  );
}
