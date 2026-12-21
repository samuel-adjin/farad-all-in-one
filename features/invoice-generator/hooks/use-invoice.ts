"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { computeTotals, parseMoney, parsePercent, parseQuantity, type CurrencyCode, type LineItem } from "../utils/invoice-math";
import type { InvoiceData, Party } from "../utils/render-invoice";

export type InvoiceForm = {
  from: Party;
  billTo: Party;
  number: string;
  issueDate: string;
  dueDate: string;
  currency: CurrencyCode;
  items: LineItem[];
  discount: string;
  tax: string;
  taxLabel: string;
  notes: string;
  pageSize: "a4" | "letter";
};

export type InvoiceErrors = Partial<Record<"fromName" | "billToName" | "items" | "discount" | "tax", string>> & {
  lines?: Record<string, { quantity?: string; unitPrice?: string }>;
};

let lineCounter = 0;
const newLine = (): LineItem => ({ id: `l${++lineCounter}`, description: "", quantity: "1", unitPrice: "" });

/** YYYY-MM-DD in the user's own time zone, as date inputs expect. */
export function localIsoDate(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Fills empty dates: the issue date defaults to today, the due date to 30 days after the issue date. */
export function resolveDates(issueDate: string, dueDate: string, now: Date): { issueDate: string; dueDate: string } {
  const issue = issueDate || localIsoDate(now);
  if (dueDate) return { issueDate: issue, dueDate };
  const [year = 0, month = 1, day = 1] = issue.split("-").map(Number);
  return { issueDate: issue, dueDate: localIsoDate(new Date(year, month - 1, day + 30)) };
}

// Dates start empty and are resolved when the PDF is made, so a prerendered page never carries the build date.
function initialForm(): InvoiceForm {
  return {
    from: { name: "", details: "" },
    billTo: { name: "", details: "" },
    number: "INV-0001",
    issueDate: "",
    dueDate: "",
    currency: "USD",
    items: [newLine()],
    discount: "",
    tax: "",
    taxLabel: "Tax",
    notes: "Payment due within 30 days. Thank you!",
    pageSize: "a4",
  };
}

/** Field-level validation; an empty result means the invoice can be made. */
export function validateInvoice(form: InvoiceForm): InvoiceErrors {
  const errors: InvoiceErrors = {};
  if (!form.from.name.trim()) errors.fromName = "Enter your name or business name.";
  if (!form.billTo.name.trim()) errors.billToName = "Enter who the invoice is for.";
  if (parsePercent(form.discount) === null) errors.discount = "Use a percentage from 0 to 100.";
  if (parsePercent(form.tax) === null) errors.tax = "Use a percentage from 0 to 100.";
  const lines: NonNullable<InvoiceErrors["lines"]> = {};
  for (const item of form.items) {
    const lineErrors: { quantity?: string; unitPrice?: string } = {};
    if (parseQuantity(item.quantity) === null) lineErrors.quantity = "Enter a number.";
    if (parseMoney(item.unitPrice) === null) lineErrors.unitPrice = "Enter a price like 120.50.";
    if (lineErrors.quantity || lineErrors.unitPrice) lines[item.id] = lineErrors;
  }
  if (Object.keys(lines).length) errors.lines = lines;
  if (!form.items.some((item) => item.description.trim())) errors.items = "Add at least one item with a description.";
  return errors;
}

export function toInvoiceData(form: InvoiceForm, now: Date): InvoiceData {
  return {
    from: form.from,
    billTo: form.billTo,
    number: form.number,
    ...resolveDates(form.issueDate, form.dueDate, now),
    currency: form.currency,
    items: form.items.filter((item) => item.description.trim() || parseMoney(item.unitPrice)),
    discountPercent: parsePercent(form.discount) ?? 0,
    taxPercent: parsePercent(form.tax) ?? 0,
    taxLabel: form.taxLabel,
    notes: form.notes,
    pageSize: form.pageSize,
  };
}

export function useInvoice() {
  const [form, setForm] = useState<InvoiceForm>(initialForm);
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pdf, setPdf] = useState<{ url: string; fileName: string; size: number } | null>(null);
  const urlRef = useRef<string | null>(null);

  const clearPdf = useCallback(() => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setPdf(null);
  }, []);

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const update = useCallback(
    (patch: Partial<InvoiceForm>) => {
      setForm((current) => ({ ...current, ...patch }));
      clearPdf();
    },
    [clearPdf],
  );

  const updateItem = useCallback(
    (id: string, patch: Partial<LineItem>) => {
      setForm((current) => ({ ...current, items: current.items.map((item) => (item.id === id ? { ...item, ...patch } : item)) }));
      clearPdf();
    },
    [clearPdf],
  );

  const addItem = useCallback(() => {
    setForm((current) => ({ ...current, items: [...current.items, newLine()] }));
    clearPdf();
  }, [clearPdf]);

  const removeItem = useCallback(
    (id: string) => {
      setForm((current) => ({ ...current, items: current.items.length > 1 ? current.items.filter((item) => item.id !== id) : current.items }));
      clearPdf();
    },
    [clearPdf],
  );

  const errors = validateInvoice(form);
  const valid = Object.keys(errors).length === 0;
  const totals = computeTotals(form.items, parsePercent(form.discount) ?? 0, parsePercent(form.tax) ?? 0);

  const generate = useCallback(async () => {
    if (busy) return false;
    if (!valid) {
      setShowErrors(true);
      return false;
    }
    setBusy(true);
    setFailed(false);
    try {
      const { renderInvoice } = await import("../utils/render-invoice");
      const bytes = await renderInvoice(toInvoiceData(form, new Date()));
      clearPdf();
      const url = URL.createObjectURL(new Blob([bytes.slice().buffer], { type: "application/pdf" }));
      urlRef.current = url;
      const safeNumber = form.number.replace(/[^a-z0-9-_]+/gi, "-").replace(/^-|-$/g, "") || "invoice";
      setPdf({ url, fileName: `invoice-${safeNumber}.pdf`, size: bytes.byteLength });
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      setBusy(false);
    }
  }, [busy, valid, form, clearPdf]);

  return {
    form,
    errors: showErrors ? errors : {},
    totals,
    busy,
    failed,
    pdf,
    update,
    updateItem,
    addItem,
    removeItem,
    generate,
  };
}

export type InvoiceController = ReturnType<typeof useInvoice>;
