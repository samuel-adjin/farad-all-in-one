"use client";

import { useEffect, useRef } from "react";
import { Check, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { ToolChip } from "@/components/shared/tool-chip";
import { getTool } from "@/config/tools";
import { formatBytes, formatPages } from "@/features/pdf-tools/shared/utils/format";
import type { SignResult } from "../hooks/use-sign-pdf";

type SignSuccessCardProps = {
  result: SignResult;
  onBack: () => void;
  onRestart: () => void;
  labels?: { title: string; back: string; restart: string };
};

const SIGN_LABELS = { title: "Your signed PDF is ready", back: "Keep signing", restart: "Sign another PDF" };

const NEXT_TOOLS = [
  { id: "merge", label: "Merge" },
  { id: "compress", label: "Compress" },
  { id: "protect", label: "Protect" },
  { id: "edit", label: "Edit" },
];

export function SignSuccessCard({ result, onBack, onRestart, labels = SIGN_LABELS }: SignSuccessCardProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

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
          {labels.title}
        </h2>
        <p className="m-0 text-body text-muted-foreground">
          Download it below. Your original file hasn’t changed.
        </p>
        <div className="mt-2 flex w-full max-w-[560px] items-center gap-3 rounded-md border border-border bg-card p-3 text-left shadow-sm">
          <FileThumb />
          <div className="min-w-0 flex-1">
            <div className="truncate text-label font-medium">{result.fileName}</div>
            <div className="font-mono text-caption leading-[18px] text-muted-foreground">
              {formatPages(result.pageCount)} · {formatBytes(result.size)}
            </div>
          </div>
          <Button asChild>
            <a href={result.url} download={result.fileName} aria-label={`Download ${result.fileName}`}>
              <Download aria-hidden="true" strokeWidth={1.75} />
              <span className="hidden sm:inline">Download</span>
            </a>
          </Button>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <PrivacyNote title="Processed in your browser.">Nothing is uploaded.</PrivacyNote>
          <Button variant="link" className="text-body-sm" onClick={onBack}>
            {labels.back}
          </Button>
          <Button variant="link" className="text-body-sm" onClick={onRestart}>
            {labels.restart}
          </Button>
        </div>
      </div>
      <div className="grid gap-4 border-t border-border p-5">
        <div className="grid justify-items-center gap-2.5">
          <span className="text-caption tracking-[0.06em] text-muted-foreground uppercase">Continue with your file</span>
          <div className="flex flex-wrap justify-center gap-2">
            {NEXT_TOOLS.map(({ id, label }) => {
              const tool = getTool(id);
              return tool ? <ToolChip key={id} icon={tool.icon} label={label} href={tool.href} /> : null;
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
