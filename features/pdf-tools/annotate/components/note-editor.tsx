"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { NoteAnnotation } from "../utils/annotations";

type NoteEditorProps = {
  note: NoteAnnotation;
  onSave: (text: string) => void;
  onDelete: () => void;
  onClose: () => void;
};

/** Edits one comment. Saving blank text removes the comment. */
export function NoteEditor({ note, onSave, onDelete, onClose }: NoteEditorProps) {
  const [text, setText] = useState(note.text);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const id = useId();

  // Put the cursor in the comment as soon as it opens.
  useEffect(() => {
    fieldRef.current?.focus();
  }, []);

  return (
    <form
      className="grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(text);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        }
        if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
          event.preventDefault();
          onSave(text);
        }
      }}
    >
      <label htmlFor={id} className="text-label font-medium">
        Comment
      </label>
      <textarea
        ref={fieldRef}
        id={id}
        value={text}
        onChange={(event) => setText(event.target.value)}
        rows={3}
        maxLength={2000}
        placeholder="Type your comment"
        className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-body outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onDelete}>
          Delete
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="sm">
          Save comment
        </Button>
      </div>
    </form>
  );
}
