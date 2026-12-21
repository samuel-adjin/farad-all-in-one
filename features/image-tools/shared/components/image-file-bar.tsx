"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/format";
import type { ImageSource } from "../hooks/use-image-source";

type ImageFileBarProps = { source: ImageSource; onReplace: () => void; onRemove: () => void };

export function ImageFileBar({ source, onReplace, onRemove }: ImageFileBarProps) {
  return (
    <div className="flex items-center gap-3 border-b border-border p-3 md:px-5 md:py-4">
      {/* eslint-disable-next-line @next/next/no-img-element -- local object URL made in the browser */}
      <img src={source.previewUrl} alt="" className="size-12 shrink-0 rounded-sm border border-border object-cover" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-label font-medium">{source.file.name}</div>
        <div className="font-mono text-body-sm text-muted-foreground">
          {source.width} × {source.height} px · {formatBytes(source.file.size)}
        </div>
      </div>
      <Button variant="outline" size="sm" onClick={onReplace}>
        Replace
      </Button>
      <Button variant="ghost" size="icon" onClick={onRemove} aria-label={`Remove ${source.file.name}`}>
        <X aria-hidden="true" strokeWidth={1.75} />
      </Button>
    </div>
  );
}
