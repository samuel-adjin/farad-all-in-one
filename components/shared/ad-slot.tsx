import { cn } from "@/lib/utils";

type AdSlotProps = { className?: string };

/**
 * Reserved, labelled ad space for public tool pages only. No ad network is
 * wired up; this renders the placeholder so layout does not shift later.
 */
export function AdSlot({ className }: AdSlotProps) {
  return (
    <aside aria-label="Advertisement" className={cn("flex justify-center", className)}>
      <div className="relative hidden h-[90px] w-[728px] max-w-full place-items-center rounded-md border border-border bg-muted text-caption text-muted-foreground md:grid">
        <span className="absolute top-1.5 left-2 text-[11px] leading-[14px] font-medium tracking-[0.04em] uppercase">
          Advertisement
        </span>
      </div>
      <div className="relative grid h-[100px] w-[320px] max-w-full place-items-center rounded-md border border-border bg-muted text-caption text-muted-foreground md:hidden">
        <span className="absolute top-1.5 left-2 text-[11px] leading-[14px] font-medium tracking-[0.04em] uppercase">
          Advertisement
        </span>
      </div>
    </aside>
  );
}
