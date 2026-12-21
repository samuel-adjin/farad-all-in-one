"use client";

import { useEffect, useId, useRef, useState, type DragEvent, type ReactNode } from "react";
import { takeSharedFile } from "@/lib/shared-file-handoff";
import { cn } from "@/lib/utils";

type FileDropZoneProps = {
  onFiles: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  className?: string;
  overClassName?: string;
  /** Renders the zone's content; call `openPicker` from a real button. */
  children: (api: { openPicker: () => void; inputId: string; isOver: boolean }) => ReactNode;
};

/**
 * Drop target plus a visually hidden native file input. Drag-and-drop is an
 * enhancement; the button from `children` is the primary, keyboard-accessible path.
 */
export function FileDropZone({
  onFiles,
  accept,
  multiple = true,
  disabled,
  className,
  overClassName,
  children,
}: FileDropZoneProps) {
  const inputId = useId();
  const [isOver, setIsOver] = useState(false);
  const onFilesRef = useRef(onFiles);

  useEffect(() => {
    onFilesRef.current = onFiles;
  });

  // A file shared from another app (see /open) arrives as if it had been dropped here.
  useEffect(() => {
    if (disabled) return;
    const shared = takeSharedFile(accept);
    if (shared) onFilesRef.current([shared]);
  }, [accept, disabled]);

  const openPicker = () => document.getElementById(inputId)?.click();

  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (disabled || !event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setIsOver(true);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    if (disabled) return;
    event.preventDefault();
    setIsOver(false);
    const dropped = Array.from(event.dataTransfer.files);
    if (dropped.length) onFiles(multiple ? dropped : dropped.slice(0, 1));
  };

  return (
    <div
      className={cn(className, isOver && overClassName)}
      data-over={isOver || undefined}
      onDragOver={onDragOver}
      onDragLeave={(event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node) || !event.currentTarget.contains(next)) setIsOver(false);
      }}
      onDrop={onDrop}
    >
      <input
        id={inputId}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(event) => {
          const picked = Array.from(event.target.files ?? []);
          // Reset so choosing the same file again still fires a change.
          event.target.value = "";
          if (picked.length) onFiles(picked);
        }}
      />
      {children({ openPicker, inputId, isOver })}
    </div>
  );
}
