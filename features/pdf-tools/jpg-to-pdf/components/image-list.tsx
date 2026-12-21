import { ArrowDown, ArrowUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";
import type { ImageItem } from "../hooks/use-jpg-to-pdf";

type ImageListProps = {
  items: readonly ImageItem[];
  onMove: (index: number, delta: number) => void;
  onRemove: (id: string) => void;
};

/** Page order is changed with buttons, so it works by keyboard and screen reader. */
export function ImageList({ items, onMove, onRemove }: ImageListProps) {
  return (
    <ol aria-label="Images, in page order" className="m-0 grid list-none gap-2 p-0">
      {items.map((item, index) => (
        <li key={item.id} className="flex items-center gap-3 rounded-md border border-border bg-card p-2 pr-1">
          <span className="w-6 text-center font-mono text-body-sm text-muted-foreground" aria-hidden="true">
            {index + 1}
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob: URL; next/image cannot optimize it */}
          <img src={item.previewUrl} alt="" className="size-12 shrink-0 rounded-sm bg-muted object-cover" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-label font-medium">{item.file.name}</div>
            <div className="font-mono text-body-sm text-muted-foreground">
              {item.format.toUpperCase()} · {formatBytes(item.file.size)}
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onMove(index, -1)}
            disabled={index === 0}
            aria-label={`Move ${item.file.name} up`}
          >
            <ArrowUp aria-hidden="true" strokeWidth={1.75} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onMove(index, 1)}
            disabled={index === items.length - 1}
            aria-label={`Move ${item.file.name} down`}
          >
            <ArrowDown aria-hidden="true" strokeWidth={1.75} />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onRemove(item.id)} aria-label={`Remove ${item.file.name}`}>
            <X aria-hidden="true" strokeWidth={1.75} />
          </Button>
        </li>
      ))}
    </ol>
  );
}
