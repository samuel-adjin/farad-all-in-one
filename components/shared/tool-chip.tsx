import Link from "next/link";
import type { LucideIcon } from "lucide-react";

type ToolChipProps = {
  href?: string;
  icon: LucideIcon;
  label: string;
};

const chipClass =
  "inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card px-3.5 text-label font-medium text-foreground hover:border-input";

/** Pill link to a tool. Tools without a route yet render as plain, non-interactive text. */
export function ToolChip({ href, icon: Icon, label }: ToolChipProps) {
  const content = (
    <>
      <Icon className="size-4 text-primary" aria-hidden="true" strokeWidth={1.75} />
      {label}
    </>
  );
  if (!href) {
    return (
      <span className={chipClass} title="Coming soon">
        {content}
      </span>
    );
  }
  return (
    <Link href={href} className={chipClass}>
      {content}
    </Link>
  );
}
