"use client";

import { useId, type KeyboardEvent, type ReactNode } from "react";
import { Bold, Italic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useDragMove } from "@/features/pdf-tools/shared/hooks/use-drag-move";
import type { NewText } from "../hooks/use-edit-pdf";
import type { Point, Viewport } from "@/features/pdf-tools/shared/utils/coords";
import { LINE_HEIGHT } from "../utils/edits";
import { composeFont, fontParts, unsupportedChars, type FontFamily } from "@/features/pdf-tools/shared/utils/font-match";
import { anchor, fontStyle } from "./page-overlays";
import { ColorControl, FontSizeControl, UnsupportedCharsAlert } from "./text-style-controls";

/** Text being typed or styled before it is applied. */
export type TextAddDraft = NewText;

const textStyle = (draft: Pick<NewText, "font" | "fontSize" | "color">, viewport: Viewport) => ({
  ...fontStyle(draft.font, draft.fontSize, viewport),
  lineHeight: LINE_HEIGHT,
  color: draft.color,
});

const lines = (text: string) => text.split("\n");

type AddedTextFieldProps = {
  viewport: Viewport;
  draft: TextAddDraft;
  onChange: (draft: TextAddDraft) => void;
  onApply: () => void;
  onCancel: () => void;
};

/** The box new text is typed into. Ctrl/⌘+Enter applies, Escape cancels. */
export function AddedTextField({ viewport, draft, onChange, onApply, onCancel }: AddedTextFieldProps) {
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      onApply();
    } else if (event.key === "Escape") {
      event.preventDefault();
      onCancel();
    }
  };
  const rows = lines(draft.text);
  const longest = Math.max(...rows.map((row) => row.length));

  return (
    <textarea
      // Focus moves here because the user just chose where to type.
      autoFocus
      aria-label="New text"
      aria-keyshortcuts="Control+Enter Meta+Enter Escape"
      placeholder="Type here"
      value={draft.text}
      rows={rows.length}
      wrap="off"
      onChange={(event) => onChange({ ...draft, text: event.target.value })}
      onKeyDown={onKeyDown}
      className="absolute z-10 resize-none overflow-hidden rounded-[2px] border-0 bg-transparent p-0 whitespace-pre shadow-[0_0_0_2px_var(--primary)] outline-none placeholder:text-muted-foreground"
      style={{
        ...anchor(draft.origin, viewport),
        ...textStyle(draft, viewport),
        width: `${Math.max(longest, 8) + 1}ch`,
        height: `${rows.length * LINE_HEIGHT}em`,
      }}
    />
  );
}

type AddedTextProps = {
  viewport: Viewport;
  text: NewText;
  label: string;
  selected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onMove: (origin: Point, message?: string) => void;
  onRemove: () => void;
};

/** Placed text. Drag or use the arrow keys to move it; Enter or double-click edits it. */
export function AddedText({ viewport, text, label, selected, onSelect, onEdit, onMove, onRemove }: AddedTextProps) {
  const move = useDragMove(viewport, ({ dx, dy }, message) =>
    onMove({ x: text.origin.x + dx, y: text.origin.y + dy }, message),
  );
  const origin = move.shift ? { x: text.origin.x + move.shift.dx, y: text.origin.y + move.shift.dy } : text.origin;

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onRemove();
    } else if (event.key === "Enter") {
      event.preventDefault();
      onEdit();
    } else {
      move.nudge(event, "Text moved.");
    }
  };

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={selected}
      aria-keyshortcuts="Enter ArrowUp ArrowDown ArrowLeft ArrowRight Delete"
      onClick={() => {
        if (!move.dragging) onSelect();
      }}
      onDoubleClick={onEdit}
      {...move.handlers}
      onKeyDown={onKeyDown}
      className={cn(
        "absolute cursor-move touch-none rounded-[2px] p-0 text-start whitespace-pre outline-none focus-visible:ring-2 focus-visible:ring-ring",
        selected ? "ring-2 ring-primary" : "hover:ring-1 hover:ring-primary",
      )}
      style={{ ...anchor(origin, viewport), ...textStyle(text, viewport) }}
    >
      {text.text}
    </button>
  );
}

const FAMILIES: readonly { value: FontFamily; label: string }[] = [
  { value: "Helvetica", label: "Sans serif" },
  { value: "TimesRoman", label: "Serif" },
  { value: "Courier", label: "Monospace" },
];

type AddedTextControlsProps = {
  title: string;
  style: Pick<NewText, "font" | "fontSize" | "color">;
  /** Text to check for characters the standard fonts can't draw. */
  text: string;
  onStyle: (change: Partial<Pick<NewText, "font" | "fontSize" | "color">>) => void;
  children: ReactNode;
};

/** Font, size and colour for added text, followed by the given actions. */
export function AddedTextControls({ title, style, text, onStyle, children }: AddedTextControlsProps) {
  const familyId = useId();
  const parts = fontParts(style.font);
  const setFont = (change: Partial<typeof parts>) => {
    const next = { ...parts, ...change };
    onStyle({ font: composeFont(next.family, next.bold, next.italic) });
  };

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-body-sm font-medium">{title}</span>
        <label htmlFor={familyId} className="sr-only">
          Font
        </label>
        <select
          id={familyId}
          value={parts.family}
          onChange={(event) => {
            const family = FAMILIES.find((f) => f.value === event.target.value)?.value;
            if (family) setFont({ family });
          }}
          className="h-8 rounded-sm border border-input bg-card px-2 text-body-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {FAMILIES.map((family) => (
            <option key={family.value} value={family.value}>
              {family.label}
            </option>
          ))}
        </select>
        <div className="flex gap-1" role="group" aria-label="Style">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Bold"
            aria-pressed={parts.bold}
            className="aria-pressed:bg-accent aria-pressed:text-accent-foreground"
            onClick={() => setFont({ bold: !parts.bold })}
          >
            <Bold aria-hidden="true" strokeWidth={1.75} />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Italic"
            aria-pressed={parts.italic}
            className="aria-pressed:bg-accent aria-pressed:text-accent-foreground"
            onClick={() => setFont({ italic: !parts.italic })}
          >
            <Italic aria-hidden="true" strokeWidth={1.75} />
          </Button>
        </div>
        <FontSizeControl fontSize={style.fontSize} onChange={(fontSize) => onStyle({ fontSize })} />
        <ColorControl color={style.color} onChange={(color) => onStyle({ color })} />
        <div className="ms-auto flex flex-wrap gap-2">{children}</div>
      </div>
      <UnsupportedCharsAlert chars={unsupportedChars(text)} />
    </div>
  );
}
