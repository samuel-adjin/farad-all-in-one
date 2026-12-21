"use client";

import { useEffect, useRef } from "react";
import { Check, Download, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { ToolChip } from "@/components/shared/tool-chip";
import { getTool } from "@/config/tools";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";
import type { CompressResult } from "../hooks/use-compress-pdf";
import { COMPRESSION_LEVELS } from "../utils/compression-levels";

type CompressSuccessCardProps = {
  result: CompressResult;
  onBack: () => void;
  onRestart: () => void;
};

const NEXT_TOOLS = [
  { id: "merge", label: "Merge" },
  { id: "split", label: "Split" },
  { id: "sign", label: "Sign" },
  { id: "protect", label: "Protect" },
];

export function CompressSuccessCard({
  result,
  onBack,
  onRestart,
}: CompressSuccessCardProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Move focus to the result so keyboard and screen-reader users land on it.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl">
      <div className="grid justify-items-center gap-3 px-4 pt-10 pb-8 text-center md:px-6">
        <span className="grid size-14 place-items-center rounded-full bg-success-subtle text-success">
          {result.keptOriginal ? (
            <Info className="size-6" aria-hidden="true" strokeWidth={1.75} />
          ) : (
            <Check className="size-6" aria-hidden="true" strokeWidth={1.75} />
          )}
        </span>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] outline-none md:text-h2"
        >
          {result.target
            ? result.target.reached
              ? `Under ${formatBytes(result.target.bytes)}`
              : `We couldn’t reach ${formatBytes(result.target.bytes)}`
            : result.keptOriginal
              ? "This PDF is already compact"
              : result.savedPercent > 0
                ? `${result.savedPercent}% smaller`
                : "Your PDF is ready"}
        </h2>
        <p className="m-0 text-body text-muted-foreground">
          {result.target && !result.target.reached ? (
            <>
              This is the smallest we could make it:{" "}
              <span className="font-mono text-foreground">
                {formatBytes(result.finalSize)}
              </span>
              . Try splitting it into smaller files.
            </>
          ) : result.keptOriginal ? (
            <>
              {COMPRESSION_LEVELS[result.level].label} compression wouldn’t make
              it smaller, so your original file is unchanged.
            </>
          ) : (
            <>
              <span className="font-mono">
                {formatBytes(result.originalSize)}
              </span>{" "}
              →{" "}
              <span className="font-mono text-foreground">
                {formatBytes(result.finalSize)}
              </span>
            </>
          )}
        </p>
        <div className="mt-2 flex w-full max-w-[560px] items-center gap-3 rounded-md border border-border bg-card p-3 text-left shadow-sm">
          <FileThumb />
          <div className="min-w-0 flex-1">
            <div className="truncate text-label font-medium">
              {result.fileName}
            </div>
            <div className="font-mono text-caption leading-[18px] text-muted-foreground">
              {formatBytes(result.finalSize)}
            </div>
          </div>
          <Button asChild>
            <a
              href={result.url}
              download={result.fileName}
              aria-label={`Download ${result.fileName}`}
            >
              <Download aria-hidden="true" strokeWidth={1.75} />
              <span className="hidden sm:inline">Download</span>
            </a>
          </Button>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <PrivacyNote title="Processed in your browser.">
            Nothing is uploaded.
          </PrivacyNote>
          {result.target ? null : (
            <Button variant="link" className="text-body-sm" onClick={onBack}>
              Try another level
            </Button>
          )}
          <Button variant="link" className="text-body-sm" onClick={onRestart}>
            Compress another PDF
          </Button>
        </div>
      </div>
      <div className="grid gap-4 border-t border-border p-5">
        <div className="grid justify-items-center gap-2.5">
          <span className="text-caption tracking-[0.06em] text-muted-foreground uppercase">
            Continue with your file
          </span>
          <div className="flex flex-wrap justify-center gap-2">
            {NEXT_TOOLS.map(({ id, label }) => {
              const tool = getTool(id);
              return tool ? (
                <ToolChip
                  key={id}
                  icon={tool.icon}
                  label={label}
                  href={tool.href}
                />
              ) : null;
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
