"use client";

import { useId, useState } from "react";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { QrOptions, QrPreviewPanel, useQrCode, type ErrorCorrection } from "@/features/link-tools/link-to-qr";
import { buildVcard, EMPTY_CONTACT, type ContactDetails } from "../utils/vcard-payload";

const inputClass =
  "h-10 w-full rounded-md border border-input bg-card px-3 text-body text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";

const FIELDS: readonly {
  key: keyof ContactDetails;
  label: string;
  type?: string;
  autoComplete: string;
  wide?: boolean;
}[] = [
  { key: "firstName", label: "First name", autoComplete: "given-name" },
  { key: "lastName", label: "Last name", autoComplete: "family-name" },
  { key: "phone", label: "Phone", type: "tel", autoComplete: "tel" },
  { key: "email", label: "Email", type: "email", autoComplete: "email" },
  { key: "organization", label: "Company", autoComplete: "organization" },
  { key: "title", label: "Job title", autoComplete: "organization-title" },
  { key: "website", label: "Website", type: "url", autoComplete: "url", wide: true },
  { key: "address", label: "Address", autoComplete: "street-address", wide: true },
];

/** Makes a QR code that saves a contact card when scanned. */
export function VcardQrTool() {
  const id = useId();
  const [contact, setContact] = useState<ContactDetails>(EMPTY_CONTACT);
  const [touched, setTouched] = useState<Partial<Record<keyof ContactDetails, boolean>>>({});
  const [size, setSize] = useState<number>(512);
  const [errorCorrection, setErrorCorrection] = useState<ErrorCorrection>("M");

  const check = buildVcard(contact);
  const qr = useQrCode(check.ok ? check.payload : null, { size, errorCorrection });
  const fieldError = (key: keyof ContactDetails) => (!check.ok && check.field === key && touched[key] ? check.error : null);
  const name = check.ok ? check.displayName : "";
  const fileBase = `contact-${name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "card"}`;

  return (
    <div className="mx-auto grid max-w-[880px] overflow-hidden rounded-lg border border-border bg-card shadow-sm md:grid-cols-[1fr_320px] md:rounded-xl">
      <div className="grid content-start gap-5 p-4 md:p-6">
        <fieldset className="m-0 grid gap-4 border-0 p-0 sm:grid-cols-2">
          <legend className="mb-3 p-0 text-label font-medium">Contact details</legend>
          {FIELDS.map((field) => {
            const error = fieldError(field.key);
            const inputId = `${id}-${field.key}`;
            return (
              <div key={field.key} className={field.wide ? "grid gap-1.5 sm:col-span-2" : "grid gap-1.5"}>
                <label htmlFor={inputId} className="text-body-sm font-medium">
                  {field.label}
                </label>
                <input
                  id={inputId}
                  type={field.type ?? "text"}
                  autoComplete={field.autoComplete}
                  value={contact[field.key]}
                  maxLength={200}
                  className={inputClass}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${inputId}-error` : undefined}
                  onChange={(event) => setContact((current) => ({ ...current, [field.key]: event.target.value }))}
                  onBlur={() => setTouched((current) => ({ ...current, [field.key]: true }))}
                />
                {error ? (
                  <p id={`${inputId}-error`} className="m-0 text-body-sm text-destructive">
                    {error}
                  </p>
                ) : null}
              </div>
            );
          })}
        </fieldset>

        <QrOptions size={size} errorCorrection={errorCorrection} onSizeChange={setSize} onErrorCorrectionChange={setErrorCorrection} />

        <PrivacyNote title="Made in your browser.">Your contact details are never sent to us.</PrivacyNote>
      </div>

      <QrPreviewPanel
        qr={qr}
        alt={`QR code with the contact card for ${name || "your contact"}`}
        fileBase={fileBase}
        idleText="Enter a name to see the QR code."
      />
    </div>
  );
}
