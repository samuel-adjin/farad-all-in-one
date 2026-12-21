"use client";

import { useEffect, useId, useRef } from "react";
import { Check, CircleAlert, Download, FileText, Loader, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChoiceChips } from "@/components/shared/choice-chips";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useInvoice, type InvoiceController } from "../hooks/use-invoice";
import { CURRENCIES, formatMoney, type CurrencyCode } from "../utils/invoice-math";

const inputClass =
  "h-10 w-full rounded-md border border-input bg-card px-3 text-body text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-invalid:border-destructive";
const textareaClass =
  "min-h-[84px] w-full rounded-md border border-input bg-card px-3 py-2 text-body text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring";
const sectionTitle = "m-0 mb-3 text-label font-semibold";

function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="m-0 text-body-sm text-destructive">
      {message}
    </p>
  ) : null;
}

export function InvoiceGeneratorTool() {
  const invoice = useInvoice();
  const id = useId();
  const { form, errors } = invoice;

  return (
    <div className="mx-auto max-w-[880px] overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl">
      <p className="sr-only" role="status" aria-live="polite">
        {invoice.busy ? "Making your invoice…" : invoice.pdf ? "Your invoice is ready to download." : ""}
      </p>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void invoice.generate();
        }}
      >
        <div className="grid gap-8 p-4 md:p-6">
          <div className="grid gap-6 md:grid-cols-2">
            <PartyFields
              legend="From"
              nameLabel="Your name or business"
              idBase={`${id}-from`}
              party={form.from}
              error={errors.fromName}
              onChange={(from) => invoice.update({ from })}
            />
            <PartyFields
              legend="Bill to"
              nameLabel="Client name"
              idBase={`${id}-to`}
              party={form.billTo}
              error={errors.billToName}
              onChange={(billTo) => invoice.update({ billTo })}
            />
          </div>

          <fieldset className="m-0 grid items-start gap-4 border-0 p-0 sm:grid-cols-2 lg:grid-cols-4">
            <legend className={sectionTitle}>Invoice details</legend>
            <label className="grid gap-1.5">
              <span className="text-body-sm font-medium">Invoice number</span>
              <input className={inputClass} value={form.number} maxLength={40} onChange={(event) => invoice.update({ number: event.target.value })} />
            </label>
            <label className="grid gap-1.5">
              <span className="text-body-sm font-medium">Issue date</span>
              <input
                type="date"
                className={inputClass}
                value={form.issueDate}
                aria-describedby={`${id}-issue-hint`}
                onChange={(event) => invoice.update({ issueDate: event.target.value })}
              />
              <span id={`${id}-issue-hint`} className="text-caption text-muted-foreground">
                Empty means today
              </span>
            </label>
            <label className="grid gap-1.5">
              <span className="text-body-sm font-medium">Due date</span>
              <input
                type="date"
                className={inputClass}
                value={form.dueDate}
                aria-describedby={`${id}-due-hint`}
                onChange={(event) => invoice.update({ dueDate: event.target.value })}
              />
              <span id={`${id}-due-hint`} className="text-caption text-muted-foreground">
                Empty means 30 days later
              </span>
            </label>
            <label className="grid gap-1.5">
              <span className="text-body-sm font-medium">Currency</span>
              <select
                className={inputClass}
                value={form.currency}
                onChange={(event) => invoice.update({ currency: event.target.value as CurrencyCode })}
              >
                {CURRENCIES.map((currency) => (
                  <option key={currency.code} value={currency.code}>
                    {currency.code} · {currency.label}
                  </option>
                ))}
              </select>
            </label>
          </fieldset>

          <LineItems invoice={invoice} />

          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_280px]">
            <label className="grid content-start gap-1.5">
              <span className="text-body-sm font-medium">Notes and payment terms</span>
              <textarea className={textareaClass} maxLength={1000} value={form.notes} onChange={(event) => invoice.update({ notes: event.target.value })} />
            </label>
            <Totals invoice={invoice} />
          </div>

          <ChoiceChips<"a4" | "letter">
            legend="Paper size"
            choices={[
              { value: "a4", label: "A4" },
              { value: "letter", label: "US Letter" },
            ]}
            value={form.pageSize}
            onChange={(pageSize) => invoice.update({ pageSize })}
          />

          {Object.keys(errors).length ? (
            <p role="alert" className="m-0 flex items-start gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              {errors.items ?? "Fix the highlighted fields to make your invoice."}
            </p>
          ) : null}
          {invoice.failed ? (
            <p role="alert" className="m-0 flex items-start gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              We couldn’t make the PDF. Try again.
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-background p-3 md:px-6 md:py-4">
          <PrivacyNote title="Made in your browser.">Your invoice details are never uploaded.</PrivacyNote>
          <Button type="submit" size="lg" className="w-full md:w-auto" aria-disabled={invoice.busy}>
            {invoice.busy ? <Loader className="animate-spin" aria-hidden="true" strokeWidth={1.75} /> : <FileText aria-hidden="true" strokeWidth={1.75} />}
            Create invoice PDF
          </Button>
        </div>
      </form>
      {invoice.pdf ? <InvoiceReady pdf={invoice.pdf} total={formatMoney(invoice.totals.total, form.currency)} /> : null}
    </div>
  );
}

type PartyFieldsProps = {
  legend: string;
  nameLabel: string;
  idBase: string;
  party: { name: string; details: string };
  error?: string;
  onChange: (party: { name: string; details: string }) => void;
};

function PartyFields({ legend, nameLabel, idBase, party, error, onChange }: PartyFieldsProps) {
  return (
    <fieldset className="m-0 grid content-start gap-3 border-0 p-0">
      <legend className={sectionTitle}>{legend}</legend>
      <div className="grid gap-1.5">
        <label htmlFor={`${idBase}-name`} className="text-body-sm font-medium">
          {nameLabel}
        </label>
        <input
          id={`${idBase}-name`}
          className={inputClass}
          value={party.name}
          maxLength={120}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${idBase}-name-error` : undefined}
          onChange={(event) => onChange({ ...party, name: event.target.value })}
        />
        <FieldError id={`${idBase}-name-error`} message={error} />
      </div>
      <label className="grid gap-1.5">
        <span className="text-body-sm font-medium">Address, email, tax ID (optional)</span>
        <textarea className={textareaClass} maxLength={500} value={party.details} onChange={(event) => onChange({ ...party, details: event.target.value })} />
      </label>
    </fieldset>
  );
}

function LineItems({ invoice }: { invoice: InvoiceController }) {
  const id = useId();
  const { form, errors, totals } = invoice;

  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className={sectionTitle}>Items</legend>
      <div className="hidden grid-cols-[minmax(0,1fr)_90px_130px_110px_40px] gap-2 pb-2 text-body-sm font-medium text-muted-foreground md:grid">
        <span id={`${id}-desc`}>Description</span>
        <span id={`${id}-qty`}>Qty</span>
        <span id={`${id}-price`}>Unit price</span>
        <span className="text-right">Amount</span>
        <span className="sr-only">Remove</span>
      </div>
      <ol className="m-0 grid list-none gap-3 p-0">
        {form.items.map((item, index) => {
          const lineErrors = errors.lines?.[item.id];
          const amount = totals.lines.find((line) => line.id === item.id)?.amount ?? 0;
          const n = index + 1;
          return (
            <li key={item.id} className="grid grid-cols-2 gap-2 rounded-md border border-border p-3 md:grid-cols-[minmax(0,1fr)_90px_130px_110px_40px] md:items-start md:border-0 md:p-0">
              <input
                aria-label={`Item ${n} description`}
                placeholder="Description"
                className={cn(inputClass, "col-span-2 md:col-span-1")}
                value={item.description}
                maxLength={300}
                onChange={(event) => invoice.updateItem(item.id, { description: event.target.value })}
              />
              <div className="grid gap-1">
                <input
                  aria-label={`Item ${n} quantity`}
                  inputMode="decimal"
                  className={inputClass}
                  value={item.quantity}
                  aria-invalid={lineErrors?.quantity ? true : undefined}
                  onChange={(event) => invoice.updateItem(item.id, { quantity: event.target.value })}
                />
                <FieldError id={`${item.id}-qty-error`} message={lineErrors?.quantity} />
              </div>
              <div className="grid gap-1">
                <input
                  aria-label={`Item ${n} unit price`}
                  inputMode="decimal"
                  placeholder="0.00"
                  className={inputClass}
                  value={item.unitPrice}
                  aria-invalid={lineErrors?.unitPrice ? true : undefined}
                  onChange={(event) => invoice.updateItem(item.id, { unitPrice: event.target.value })}
                />
                <FieldError id={`${item.id}-price-error`} message={lineErrors?.unitPrice} />
              </div>
              <span className="self-center text-right font-mono text-body" aria-label={`Item ${n} amount`}>
                {formatMoney(amount, form.currency)}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="justify-self-end"
                onClick={() => invoice.removeItem(item.id)}
                aria-label={`Remove item ${n}`}
                disabled={form.items.length === 1}
              >
                <Trash2 aria-hidden="true" strokeWidth={1.75} />
              </Button>
            </li>
          );
        })}
      </ol>
      <Button type="button" variant="outline" size="sm" className="mt-3" onClick={invoice.addItem}>
        <Plus aria-hidden="true" strokeWidth={1.75} />
        Add item
      </Button>
    </fieldset>
  );
}

function Totals({ invoice }: { invoice: InvoiceController }) {
  const id = useId();
  const { form, totals, errors } = invoice;
  return (
    <div className="grid content-start gap-3 rounded-md bg-muted p-4">
      <div className="flex justify-between text-body">
        <span className="text-muted-foreground">Subtotal</span>
        <span className="font-mono">{formatMoney(totals.subtotal, form.currency)}</span>
      </div>
      <div className="grid gap-1">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor={`${id}-discount`} className="text-body-sm text-muted-foreground">
            Discount %
          </label>
          <input
            id={`${id}-discount`}
            inputMode="decimal"
            placeholder="0"
            className={cn(inputClass, "h-9 w-24 text-right")}
            value={form.discount}
            aria-invalid={errors.discount ? true : undefined}
            aria-describedby={errors.discount ? `${id}-discount-error` : undefined}
            onChange={(event) => invoice.update({ discount: event.target.value })}
          />
        </div>
        <FieldError id={`${id}-discount-error`} message={errors.discount} />
      </div>
      <div className="grid gap-1">
        <div className="flex items-center justify-between gap-2">
          <input
            aria-label="Tax name"
            className={cn(inputClass, "h-9 w-24")}
            value={form.taxLabel}
            maxLength={20}
            onChange={(event) => invoice.update({ taxLabel: event.target.value })}
          />
          <input
            aria-label="Tax %"
            inputMode="decimal"
            placeholder="0"
            className={cn(inputClass, "h-9 w-24 text-right")}
            value={form.tax}
            aria-invalid={errors.tax ? true : undefined}
            aria-describedby={errors.tax ? `${id}-tax-error` : undefined}
            onChange={(event) => invoice.update({ tax: event.target.value })}
          />
        </div>
        <FieldError id={`${id}-tax-error`} message={errors.tax} />
      </div>
      <div className="flex justify-between border-t border-border pt-3 text-base font-semibold">
        <span>Total</span>
        <span className="font-mono">{formatMoney(totals.total, form.currency)}</span>
      </div>
    </div>
  );
}

function InvoiceReady({ pdf, total }: { pdf: { url: string; fileName: string; size: number }; total: string }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, [pdf.url]);
  return (
    <div className="grid justify-items-center gap-3 border-t border-border px-4 pt-8 pb-6 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-success-subtle text-success">
        <Check className="size-5" aria-hidden="true" strokeWidth={1.75} />
      </span>
      <h2 ref={headingRef} tabIndex={-1} className="m-0 text-[22px] leading-[28px] font-semibold outline-none">
        Your invoice is ready
      </h2>
      <p className="m-0 font-mono text-body-sm text-muted-foreground">
        Total {total} · {formatBytes(pdf.size)}
      </p>
      <Button asChild size="lg" className="w-full sm:w-auto sm:min-w-[260px]">
        <a href={pdf.url} download={pdf.fileName}>
          <Download aria-hidden="true" strokeWidth={1.75} />
          Download invoice PDF
        </a>
      </Button>
      <p className="m-0 text-body-sm text-muted-foreground">Change anything above and create it again; nothing is saved.</p>
    </div>
  );
}
