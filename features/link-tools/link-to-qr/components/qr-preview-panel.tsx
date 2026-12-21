"use client";

import { useState } from "react";
import { Check, Copy, Download, LoaderCircle, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { QrState } from "../hooks/use-qr-code";

type QrPreviewPanelProps = {
  qr: QrState;
  /** Accessible name for the code image, e.g. "QR code for https://example.com/". */
  alt: string;
  fileBase: string;
  idleText: string;
};

const canCopyImage = () =>
  typeof navigator !== "undefined" && typeof ClipboardItem !== "undefined" && Boolean(navigator.clipboard?.write);

/** Live preview with PNG and SVG downloads, shared by every QR tool. */
export function QrPreviewPanel({ qr, alt, fileBase, idleText }: QrPreviewPanelProps) {
  const [copied, setCopied] = useState<{ src: string; status: "copied" | "failed" } | null>(null);
  const pngUrl = qr.status === "ready" ? qr.images.pngDataUrl : null;
  // A copy result only applies to the code it was made for.
  const copyStatus = copied && copied.src === pngUrl ? copied.status : "idle";

  async function copyImage() {
    if (!pngUrl) return;
    try {
      const blob = await (await fetch(pngUrl)).blob();
      await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
      setCopied({ src: pngUrl, status: "copied" });
    } catch {
      setCopied({ src: pngUrl, status: "failed" });
    }
  }

  return (
    <div className="grid content-start justify-items-center gap-4 border-t border-border bg-muted/40 p-4 md:border-t-0 md:border-l md:p-6">
      <div className="grid aspect-square w-full max-w-[240px] place-items-center rounded-md border border-border bg-white">
        {qr.status === "ready" ? (
          // eslint-disable-next-line @next/next/no-img-element -- data URL generated in the browser; next/image adds nothing here.
          <img src={qr.images.pngDataUrl} alt={alt} className="size-full" />
        ) : qr.status === "loading" ? (
          <LoaderCircle className="size-6 animate-spin text-muted-foreground" aria-hidden="true" strokeWidth={1.75} />
        ) : (
          <QrCode className="size-10 text-muted-foreground" aria-hidden="true" strokeWidth={1.5} />
        )}
      </div>

      <p role="status" aria-live="polite" className="m-0 text-center text-body-sm text-muted-foreground">
        {qr.status === "idle" && idleText}
        {qr.status === "loading" && "Making your QR code…"}
        {qr.status === "ready" && (copyStatus === "copied" ? "Copied to clipboard." : "Your QR code is ready.")}
        {qr.status === "error" && <span className="text-destructive">{qr.message}</span>}
      </p>
      {copyStatus === "failed" ? (
        <p role="alert" className="m-0 text-center text-body-sm text-destructive">
          Your browser blocked copying. Download the image instead.
        </p>
      ) : null}

      {qr.status === "ready" ? (
        <div className="grid w-full gap-2">
          <Button asChild>
            <a href={qr.images.pngDataUrl} download={`${fileBase}.png`}>
              <Download aria-hidden="true" strokeWidth={1.75} />
              Download PNG
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href={qr.images.svgDataUrl} download={`${fileBase}.svg`}>
              <Download aria-hidden="true" strokeWidth={1.75} />
              Download SVG
            </a>
          </Button>
          {canCopyImage() ? (
            <Button variant="ghost" onClick={copyImage}>
              {copyStatus === "copied" ? <Check aria-hidden="true" strokeWidth={1.75} /> : <Copy aria-hidden="true" strokeWidth={1.75} />}
              Copy image
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="grid w-full gap-2">
          <Button disabled>
            <Download aria-hidden="true" strokeWidth={1.75} />
            Download PNG
          </Button>
          <Button disabled variant="outline">
            <Download aria-hidden="true" strokeWidth={1.75} />
            Download SVG
          </Button>
        </div>
      )}
    </div>
  );
}
