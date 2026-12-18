import type { ReactNode } from "react";
import { Lock, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type PrivacyNoteProps = {
  title: ReactNode;
  children?: ReactNode;
  icon?: LucideIcon;
  className?: string;
};

/** Inkwell PrivacyCue: says where the file goes. */
export function PrivacyNote({ title, children, icon: Icon = Lock, className }: PrivacyNoteProps) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-body-sm text-muted-foreground", className)}>
      <Icon className="size-4 shrink-0 text-success" aria-hidden="true" strokeWidth={1.75} />
      <span>
        <strong className="font-medium text-foreground">{title}</strong>
        {children ? <> {children}</> : null}
      </span>
    </span>
  );
}
