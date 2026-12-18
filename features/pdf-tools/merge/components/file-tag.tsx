import { cn } from "@/lib/utils";

/** The A / B / C label that ties a page back to its file. */
export function FileTag({ tag, className }: { tag: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-grid h-5 min-w-5 shrink-0 place-items-center rounded-sm bg-accent px-1 font-mono text-caption font-semibold text-accent-foreground",
        className,
      )}
    >
      {tag}
    </span>
  );
}
