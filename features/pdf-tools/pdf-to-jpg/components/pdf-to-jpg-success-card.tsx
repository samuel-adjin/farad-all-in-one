"use client";

import { useEffect, useRef } from "react";
import { Check, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";
import type { JpgImage } from "../hooks/use-pdf-to-jpg";

type PdfToJpgSuccessCardProps = { images: readonly JpgImage[]; onBack: () => void; onRestart: () => void };

export function PdfToJpgSuccessCard({ images, onBack, onRestart }: PdfToJpgSuccessCardProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Move focus to the result so keyboard and screen-reader users land on it.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const single = images.length === 1;

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl">
      <div className="grid justify-items-center gap-3 px-4 pt-10 pb-6 text-center md:px-6">
        <span className="grid size-14 place-items-center rounded-full bg-success-subtle text-success">
          <Check className="size-6" aria-hidden="true" strokeWidth={1.75} />
        </span>
        <h2 ref={headingRef} tabIndex={-1} className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] outline-none md:text-h2">
          {single ? "Your image is ready" : `Your ${images.length} images are ready`}
        </h2>
        <p className="m-0 text-body text-muted-foreground">{single ? "Download it below." : "One JPG per page. Download each image below."}</p>
      </div>
      <ul aria-label="Converted images" className="m-0 grid list-none grid-cols-2 gap-3 px-4 pb-6 sm:grid-cols-3 md:px-6">
        {images.map((image) => (
          <li key={image.url} className="grid gap-2 rounded-md border border-border bg-card p-2 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element -- local blob URL; next/image cannot optimize it */}
            <img src={image.url} alt={`Page ${image.pageNumber}`} className="aspect-[3/4] w-full rounded-sm bg-muted object-contain" />
            <div className="min-w-0">
              <div className="truncate text-body-sm font-medium">{image.fileName}</div>
              <div className="font-mono text-caption leading-[18px] text-muted-foreground">{formatBytes(image.size)}</div>
            </div>
            <Button asChild variant="outline" size="sm">
              <a href={image.url} download={image.fileName} aria-label={`Download ${image.fileName}`}>
                <Download aria-hidden="true" strokeWidth={1.75} />
                Download
              </a>
            </Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-border p-4">
        <PrivacyNote title="Processed in your browser.">Nothing is uploaded.</PrivacyNote>
        <Button variant="link" className="text-body-sm" onClick={onBack}>
          Change quality
        </Button>
        <Button variant="link" className="text-body-sm" onClick={onRestart}>
          Convert another PDF
        </Button>
      </div>
    </div>
  );
}
