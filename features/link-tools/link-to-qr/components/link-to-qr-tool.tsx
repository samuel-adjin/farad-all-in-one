"use client";

import { useId, useState } from "react";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { useQrCode } from "../hooks/use-qr-code";
import { qrFileBaseName, type ErrorCorrection } from "../utils/generate-qr";
import { MAX_URL_LENGTH, normalizeUrl } from "../utils/normalize-url";
import { QrOptions } from "./qr-options";
import { QrPreviewPanel } from "./qr-preview-panel";

const inputClass =
  "h-10 w-full rounded-md border border-input bg-card px-3 text-body text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";

export function LinkToQrTool() {
  const inputId = useId();
  const errorId = useId();
  const [input, setInput] = useState("");
  const [touched, setTouched] = useState(false);
  const [size, setSize] = useState<number>(512);
  const [errorCorrection, setErrorCorrection] = useState<ErrorCorrection>("M");

  const normalized = input.trim() ? normalizeUrl(input) : null;
  const url = normalized?.ok ? normalized.url : null;
  // Errors show once the field has been left, so typing isn't interrupted.
  const fieldError = touched && normalized && !normalized.ok ? normalized.error : null;
  const qr = useQrCode(url, { size, errorCorrection });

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
            onChange={(event) => setInput(event.target.value)}
            onBlur={() => setTouched(true)}
          />
          {fieldError ? (
            <p id={errorId} className="m-0 text-body-sm text-destructive">
              {fieldError}
            </p>
          ) : null}
        </div>

        <QrOptions size={size} errorCorrection={errorCorrection} onSizeChange={setSize} onErrorCorrectionChange={setErrorCorrection} />

        <PrivacyNote title="Made in your browser.">Your link is never sent to us.</PrivacyNote>
      </div>

      <QrPreviewPanel
        qr={qr}
        alt={`QR code for ${url ?? "your link"}`}
        fileBase={url ? qrFileBaseName(url) : "qr-code"}
        idleText="Enter a link to see its QR code."
      />
    </div>
  );
}
