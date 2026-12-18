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
import type { MergeResult } from "../hooks/use-merge-pdf";
import { formatBytes, formatPages, pluralFiles } from "@/features/pdf-tools/shared/utils/format";

type SuccessCardProps = {
  result: MergeResult;
  onRestart: () => void;
};

const NEXT_TOOLS = [
  { id: "compress", label: "Compress" },
  { id: "sign", label: "Sign" },
  { id: "page-numbers", label: "Add page numbers" },
  { id: "protect", label: "Protect" },
];

export function SuccessCard({ result, onRestart }: SuccessCardProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Move focus to the result so keyboard and screen-reader users land on it.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl">
      <div className="grid justify-items-center gap-3 px-6 pt-10 pb-8 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-success-subtle text-success">
          <Check className="size-6" aria-hidden="true" strokeWidth={1.75} />
        </span>
        <h2 ref={headingRef} tabIndex={-1} className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] outline-none md:text-h2">
          Your PDF is ready
        </h2>
        <p className="m-0 text-body text-muted-foreground">
          {result.fileCount === 1
            ? `Your selected pages are saved as one ${result.pageCount}-page PDF.`
            : `${pluralFiles(result.fileCount)} merged into one ${result.pageCount}-page PDF.`}
        </p>
        <div className="mt-2 flex w-full max-w-[520px] items-center gap-3 rounded-md border border-border bg-card p-3 text-left shadow-sm">
          <FileThumb />
          <div className="min-w-0 flex-1">
            <div className="truncate text-label font-medium">{result.fileName}</div>
            <div className="font-mono text-caption leading-[18px] text-muted-foreground">
              {formatPages(result.pageCount)} · {formatBytes(result.size)}
            </div>
          </div>
        </div>
        <Button asChild size="lg" className="mt-2 w-full sm:w-auto sm:min-w-[280px]">
          <a href={result.url} download={result.fileName}>
            <Download aria-hidden="true" strokeWidth={1.75} />
            Download merged PDF
          </a>
        </Button>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <PrivacyNote title="Processed in your browser.">Nothing is uploaded.</PrivacyNote>
          <Button variant="link" className="text-body-sm" onClick={onRestart}>
            Merge other files
          </Button>
        </div>
      </div>
      <div className="grid gap-4 border-t border-border p-5">
        <div className="grid justify-items-center gap-2.5">
          <span className="text-caption tracking-[0.06em] text-muted-foreground uppercase">Continue with this PDF</span>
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
            <b className="font-semibold">Keep it in Inkwell</b> — save to a folder, share a link, and track who signs.{" "}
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
