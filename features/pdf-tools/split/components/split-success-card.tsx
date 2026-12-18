"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Check, Cloud, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { ToolChip } from "@/components/shared/tool-chip";
import { PLANS } from "@/config/plans";
import { ROUTES } from "@/config/routes";
import { getTool } from "@/config/tools";
import { formatBytes, formatPages } from "@/features/pdf-tools/shared/utils/format";
import type { SplitPart } from "../hooks/use-split-pdf";

type SplitSuccessCardProps = {
  parts: readonly SplitPart[];
  onBack: () => void;
  onRestart: () => void;
};

const NEXT_TOOLS = [
  { id: "merge", label: "Merge" },
  { id: "compress", label: "Compress" },
  { id: "sign", label: "Sign" },
  { id: "rotate", label: "Rotate" },
];

export function SplitSuccessCard({ parts, onBack, onRestart }: SplitSuccessCardProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const single = parts.length === 1;

  // Move focus to the result so keyboard and screen-reader users land on it.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl">
      <div className="grid justify-items-center gap-3 px-4 pt-10 pb-8 text-center md:px-6">
        <span className="grid size-14 place-items-center rounded-full bg-success-subtle text-success">
          <Check className="size-6" aria-hidden="true" strokeWidth={1.75} />
        </span>
        <h2 ref={headingRef} tabIndex={-1} className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] outline-none md:text-h2">
          {single ? "Your PDF is ready" : `${parts.length} PDFs are ready`}
        </h2>
        <p className="m-0 text-body text-muted-foreground">
          {single ? "Download it below." : "Download each file below."}
        </p>
        <ul aria-label="Split files" className="mt-2 grid w-full max-w-[560px] list-none gap-2 p-0 text-left">
          {parts.map((part) => (
            <li key={part.url} className="flex items-center gap-3 rounded-md border border-border bg-card p-3 shadow-sm">
              <FileThumb />
              <div className="min-w-0 flex-1">
                <div className="truncate text-label font-medium">{part.fileName}</div>
                <div className="font-mono text-caption leading-[18px] text-muted-foreground">
                  {formatPages(part.pageCount)} · {formatBytes(part.size)}
                </div>
              </div>
              <Button asChild size={single ? "default" : "sm"} variant={single ? "default" : "outline"}>
                <a href={part.url} download={part.fileName} aria-label={`Download ${part.fileName}`}>
                  <Download aria-hidden="true" strokeWidth={1.75} />
                  <span className="hidden sm:inline">Download</span>
                </a>
              </Button>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <PrivacyNote title="Processed in your browser.">Nothing is uploaded.</PrivacyNote>
          <Button variant="link" className="text-body-sm" onClick={onBack}>
            Change pages
          </Button>
          <Button variant="link" className="text-body-sm" onClick={onRestart}>
            Split another PDF
          </Button>
        </div>
      </div>
      <div className="grid gap-4 border-t border-border p-5">
        <div className="grid justify-items-center gap-2.5">
          <span className="text-caption tracking-[0.06em] text-muted-foreground uppercase">Continue with your files</span>
          <div className="flex flex-wrap justify-center gap-2">
            {NEXT_TOOLS.map(({ id, label }) => {
              const tool = getTool(id);
              return tool ? <ToolChip key={id} icon={tool.icon} label={label} href={tool.href} /> : null;
            })}
          </div>
        </div>
        <div className="grid grid-cols-[auto_1fr] items-center gap-4 rounded-lg bg-accent p-4 text-accent-foreground md:grid-cols-[auto_1fr_auto]">
          <Cloud className="size-5" aria-hidden="true" strokeWidth={1.75} />
          <p className="m-0 text-body-sm">
            <b className="font-semibold">Keep them in Inkwell</b> — save to a folder, share a link, and track who signs.{" "}
            {PLANS.premium.storageLabel} for ${PLANS.premium.priceMonthlyUsd}/month.
          </p>
          <Button asChild variant="outline" size="sm" className="col-span-full md:col-span-1">
            <Link href={ROUTES.pricing}>Save to Inkwell</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
