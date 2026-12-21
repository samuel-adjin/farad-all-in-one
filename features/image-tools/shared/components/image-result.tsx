"use client";

import { useEffect, useRef } from "react";
import { Check, Download, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { formatBytes } from "@/lib/format";

type ImageResultProps = {
  url: string;
  fileName: string;
  size: number;
  width: number;
  height: number;
  /** Shown as the heading; falls back to "Your image is ready". */
  heading?: string;
  /** Extra explanation, e.g. when a target size couldn't be reached. */
  note?: string;
  warning?: boolean;
  /** Preview on a checkerboard so transparency is visible. */
  transparent?: boolean;
};

/** Result panel with preview, size and download. Focus moves here when it appears. */
export function ImageResult({ url, fileName, size, width, height, heading, note, warning, transparent }: ImageResultProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, [url]);

  return (
    <div className="grid justify-items-center gap-3 border-t border-border px-4 pt-8 pb-6 text-center md:px-6">
      <span className={warning ? "grid size-12 place-items-center rounded-full bg-muted text-muted-foreground" : "grid size-12 place-items-center rounded-full bg-success-subtle text-success"}>
        {warning ? <Info className="size-5" aria-hidden="true" strokeWidth={1.75} /> : <Check className="size-5" aria-hidden="true" strokeWidth={1.75} />}
      </span>
      <h2 ref={headingRef} tabIndex={-1} className="m-0 text-[22px] leading-[28px] font-semibold tracking-[-0.02em] outline-none">
        {heading ?? "Your image is ready"}
      </h2>
      {note ? <p className="m-0 max-w-[520px] text-body text-muted-foreground">{note}</p> : null}
      <div
        className={
          transparent
            ? "grid max-h-[320px] max-w-full place-items-center overflow-hidden rounded-md border border-border bg-[repeating-conic-gradient(var(--muted)_0_25%,var(--card)_0_50%)] bg-[length:16px_16px] p-2"
            : "grid max-h-[320px] max-w-full place-items-center overflow-hidden rounded-md border border-border bg-muted p-2"
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- local object URL made in the browser */}
        <img src={url} alt={`Preview of ${fileName}`} className="max-h-[300px] max-w-full object-contain" />
      </div>
      <p className="m-0 font-mono text-body-sm text-muted-foreground">
        {width} × {height} px · {formatBytes(size)}
      </p>
      <Button asChild size="lg" className="w-full sm:w-auto sm:min-w-[260px]">
        <a href={url} download={fileName}>
          <Download aria-hidden="true" strokeWidth={1.75} />
          Download {fileName.split(".").pop()?.toUpperCase()}
        </a>
      </Button>
      <PrivacyNote title="Made in your browser.">Nothing is uploaded.</PrivacyNote>
    </div>
  );
}
