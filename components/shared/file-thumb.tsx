/**
 * Generic document glyph with a format label, as in the Inkwell FileCard.
 * Pass `src` (e.g. a rendered first page) to show a real preview instead.
 */
export function FileThumb({ label = "PDF", src }: { label?: string; src?: string }) {
  if (src) {
    return (
      <div aria-hidden="true" className="relative h-13 w-10 shrink-0 overflow-hidden rounded-[4px] border border-border bg-card">
        {/* eslint-disable-next-line @next/next/no-img-element -- local blob: URL; next/image cannot optimize it */}
        <img src={src} alt="" className="size-full object-cover object-top" />
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      className="relative h-13 w-10 shrink-0 overflow-hidden rounded-[4px] border border-border bg-card"
    >
      <span className="absolute inset-x-[7px] top-[9px] h-[3px] rounded-[2px] bg-foreground/55" />
      {[16, 22, 28, 34].map((top) => (
        <span key={top} className="absolute inset-x-[7px] h-[3px] rounded-[2px] bg-border" style={{ top }} />
      ))}
      <span className="absolute right-[3px] bottom-[3px] text-[8px] leading-[10px] font-semibold text-destructive">
        {label}
      </span>
    </div>
  );
}
