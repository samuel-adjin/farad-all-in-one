"use client";

import { useId, useState } from "react";
import { Check, Copy, Download, LoaderCircle, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { cn } from "@/lib/utils";
import { useQrCode } from "../hooks/use-qr-code";
import { qrFileBaseName, type ErrorCorrection } from "../utils/generate-qr";
import { MAX_URL_LENGTH, normalizeUrl } from "../utils/normalize-url";

const SIZE_OPTIONS = [
  { value: 256, label: "Small", hint: "256 px" },
  { value: 512, label: "Medium", hint: "512 px" },
  { value: 1024, label: "Large", hint: "1024 px, for print" },
] as const;

const ERROR_CORRECTION_OPTIONS: readonly { value: ErrorCorrection; label: string; hint: string }[] = [
  { value: "M", label: "Standard", hint: "Best for screens" },
  { value: "Q", label: "Sturdy", hint: "Survives smudges" },
  { value: "H", label: "Maximum", hint: "For damage or a logo on top" },
];

const inputClass =
  "h-10 w-full rounded-md border border-input bg-card px-3 text-body text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";

const optionClass = (selected: boolean) =>
  cn(
    "flex cursor-pointer items-start gap-2.5 rounded-md border border-input bg-card p-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
    selected && "border-primary bg-accent",
  );

const canCopyImage = () =>
  typeof navigator !== "undefined" && typeof ClipboardItem !== "undefined" && Boolean(navigator.clipboard?.write);

export function LinkToQrTool() {
  const inputId = useId();
  const errorId = useId();
  const [input, setInput] = useState("");
  const [touched, setTouched] = useState(false);
  const [size, setSize] = useState<number>(512);
  const [errorCorrection, setErrorCorrection] = useState<ErrorCorrection>("M");
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");

  const normalized = input.trim() ? normalizeUrl(input) : null;
  const url = normalized?.ok ? normalized.url : null;
  // Errors show once the field has been left, so typing isn't interrupted.
  const fieldError = touched && normalized && !normalized.ok ? normalized.error : null;
  const qr = useQrCode(url, { size, errorCorrection });
  const fileBase = url ? qrFileBaseName(url) : "qr-code";

  async function copyImage() {
    if (qr.status !== "ready") return;
    try {
      const blob = await (await fetch(qr.images.pngDataUrl)).blob();
      await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  }

  return (
    <div className="mx-auto grid max-w-[880px] overflow-hidden rounded-lg border border-border bg-card shadow-sm md:grid-cols-[1fr_320px] md:rounded-xl">
      <div className="grid content-start gap-5 p-4 md:p-6">
        <div className="grid gap-2">
          <label htmlFor={inputId} className="text-label font-medium">
            Link
          </label>
          <input
            id={inputId}
            type="url"
            inputMode="url"
            autoComplete="url"
            spellCheck={false}
            placeholder="https://example.com"
            maxLength={MAX_URL_LENGTH + 100}
            value={input}
            className={inputClass}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? errorId : undefined}
            onChange={(event) => {
              setInput(event.target.value);
              setCopyStatus("idle");
            }}
            onBlur={() => setTouched(true)}
          />
          {fieldError ? (
            <p id={errorId} className="m-0 text-body-sm text-destructive">
              {fieldError}
            </p>
          ) : null}
        </div>

        <fieldset className="m-0 grid gap-2 border-0 p-0">
          <legend className="mb-2 p-0 text-label font-medium">Size</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {SIZE_OPTIONS.map((option) => (
              <label key={option.value} className={optionClass(size === option.value)}>
                <input
                  type="radio"
                  name="qr-size"
                  value={option.value}
                  checked={size === option.value}
                  onChange={() => setSize(option.value)}
                  className="mt-1 accent-primary"
                />
                <span className="grid">
                  <span className="text-label font-medium">{option.label}</span>
                  <span className="text-body-sm text-muted-foreground">{option.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="m-0 grid gap-2 border-0 p-0">
          <legend className="mb-2 p-0 text-label font-medium">Error correction</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {ERROR_CORRECTION_OPTIONS.map((option) => (
              <label key={option.value} className={optionClass(errorCorrection === option.value)}>
                <input
                  type="radio"
                  name="qr-error-correction"
                  value={option.value}
                  checked={errorCorrection === option.value}
                  onChange={() => setErrorCorrection(option.value)}
                  className="mt-1 accent-primary"
                />
                <span className="grid">
                  <span className="text-label font-medium">{option.label}</span>
                  <span className="text-body-sm text-muted-foreground">{option.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <PrivacyNote title="Made in your browser.">Your link is never sent to us.</PrivacyNote>
      </div>

      <div className="grid content-start justify-items-center gap-4 border-t border-border bg-muted/40 p-4 md:border-t-0 md:border-l md:p-6">
        <div className="grid aspect-square w-full max-w-[240px] place-items-center rounded-md border border-border bg-white">
          {qr.status === "ready" ? (
            // eslint-disable-next-line @next/next/no-img-element -- data URL generated in the browser; next/image adds nothing here.
            <img src={qr.images.pngDataUrl} alt={`QR code for ${url ?? "your link"}`} className="size-full" />
          ) : qr.status === "loading" ? (
            <LoaderCircle className="size-6 animate-spin text-muted-foreground" aria-hidden="true" strokeWidth={1.75} />
          ) : (
            <QrCode className="size-10 text-muted-foreground" aria-hidden="true" strokeWidth={1.5} />
          )}
        </div>

        <p role="status" aria-live="polite" className="m-0 text-center text-body-sm text-muted-foreground">
          {qr.status === "idle" && "Enter a link to see its QR code."}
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
                {copyStatus === "copied" ? (
                  <Check aria-hidden="true" strokeWidth={1.75} />
                ) : (
                  <Copy aria-hidden="true" strokeWidth={1.75} />
                )}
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
    </div>
  );
}
