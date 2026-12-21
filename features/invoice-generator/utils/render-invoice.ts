/** Draws an invoice as a PDF in the browser with pdf-lib. Nothing is uploaded. */

import type { PDFFont, PDFPage } from "pdf-lib";
import { computeTotals, formatMoney, parseMoney, parseQuantity, type CurrencyCode, type LineItem } from "./invoice-math";

export type Party = { name: string; details: string };

export type InvoiceData = {
  from: Party;
  billTo: Party;
  number: string;
  issueDate: string;
  dueDate: string;
  currency: CurrencyCode;
  items: LineItem[];
  discountPercent: number;
  taxPercent: number;
  taxLabel: string;
  notes: string;
  pageSize: "a4" | "letter";
};

const PAGE_SIZES = { a4: [595.28, 841.89], letter: [612, 792] } as const;
const MARGIN = 48;
const INK = { r: 0.09, g: 0.09, b: 0.1 };
const MUTED = { r: 0.36, g: 0.36, b: 0.34 };
const RULE = { r: 0.86, g: 0.86, b: 0.84 };

/**
 * The standard PDF fonts only cover Western European characters. Anything
 * else is replaced, rather than failing the whole invoice.
 */
export function makeTextSanitizer(font: Pick<PDFFont, "encodeText">) {
  const cache = new Map<string, boolean>();
  const drawable = (char: string) => {
    let ok = cache.get(char);
    if (ok === undefined) {
      try {
        font.encodeText(char);
        ok = true;
      } catch {
        ok = false;
      }
      cache.set(char, ok);
    }
    return ok;
  };
  return (text: string) =>
    Array.from(text.replace(/\t/g, " "))
      .map((char) => (char === "\n" || drawable(char) ? char : "?"))
      .join("");
}

/** Greedy word wrap; very long words are split so nothing runs off the page. */
export function wrapText(text: string, measure: (value: string) => number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const candidate = line ? `${line} ${word}` : word;
      if (measure(candidate) <= maxWidth) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      let rest = word;
      while (measure(rest) > maxWidth && rest.length > 1) {
        let cut = rest.length - 1;
        while (cut > 1 && measure(rest.slice(0, cut)) > maxWidth) cut--;
        lines.push(rest.slice(0, cut));
        rest = rest.slice(cut);
      }
      line = rest;
    }
    lines.push(line);
  }
  return lines;
}

export async function renderInvoice(data: InvoiceData): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  doc.setTitle(`Invoice ${data.number}`.trim());
  doc.setCreator("Inkwell invoice generator");
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const clean = makeTextSanitizer(regular);
  const [pageWidth, pageHeight] = PAGE_SIZES[data.pageSize];
  const contentWidth = pageWidth - MARGIN * 2;
  const color = (c: { r: number; g: number; b: number }) => rgb(c.r, c.g, c.b);

  let page: PDFPage = doc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - MARGIN;

  const text = (value: string, x: number, size: number, options: { font?: PDFFont; muted?: boolean; align?: "left" | "right" } = {}) => {
    const font = options.font ?? regular;
    const safe = clean(value);
    const width = font.widthOfTextAtSize(safe, size);
    page.drawText(safe, {
      x: options.align === "right" ? x - width : x,
      y,
      size,
      font,
      color: color(options.muted ? MUTED : INK),
    });
  };
  const rule = () => {
    page.drawLine({ start: { x: MARGIN, y }, end: { x: pageWidth - MARGIN, y }, thickness: 0.75, color: color(RULE) });
  };
  const ensureSpace = (needed: number) => {
    if (y - needed >= MARGIN) return;
    page = doc.addPage([pageWidth, pageHeight]);
    y = pageHeight - MARGIN;
  };
  const block = (value: string, x: number, width: number, size: number, muted = false) => {
    const lines = wrapText(clean(value), (s) => regular.widthOfTextAtSize(s, size), width);
    for (const line of lines) {
      ensureSpace(size + 4);
      text(line, x, size, { muted });
      y -= size + 4;
    }
  };

  // Header: sender on the left, title and invoice facts on the right.
  const headerTop = y;
  text(data.from.name || "Your business", MARGIN, 16, { font: bold });
  y -= 22;
  block(data.from.details, MARGIN, contentWidth / 2 - 12, 10, true);
  const leftBottom = y;

  y = headerTop;
  text("INVOICE", pageWidth - MARGIN, 22, { font: bold, align: "right" });
  y -= 28;
  const facts = [
    ["Invoice no.", data.number],
    ["Issue date", data.issueDate],
    ["Due date", data.dueDate],
  ].filter(([, value]) => value?.trim());
  for (const [label, value] of facts) {
    text(`${label}  ${value}`, pageWidth - MARGIN, 10, { align: "right", muted: label !== "Invoice no." });
    y -= 15;
  }
  y = Math.min(y, leftBottom) - 18;

  text("BILL TO", MARGIN, 9, { font: bold, muted: true });
  y -= 15;
  text(data.billTo.name || "Client", MARGIN, 12, { font: bold });
  y -= 16;
  block(data.billTo.details, MARGIN, contentWidth / 2, 10, true);
  y -= 16;

  // Line items table.
  const columns = { qty: pageWidth - MARGIN - 210, price: pageWidth - MARGIN - 100, amount: pageWidth - MARGIN };
  const descriptionWidth = columns.qty - MARGIN - 50;
  const tableHeader = () => {
    text("DESCRIPTION", MARGIN, 9, { font: bold, muted: true });
    text("QTY", columns.qty, 9, { font: bold, muted: true, align: "right" });
    text("UNIT PRICE", columns.price, 9, { font: bold, muted: true, align: "right" });
    text("AMOUNT", columns.amount, 9, { font: bold, muted: true, align: "right" });
    y -= 8;
    rule();
    y -= 16;
  };
  tableHeader();

  const totals = computeTotals(data.items, data.discountPercent, data.taxPercent);
  data.items.forEach((item, index) => {
    const lines = wrapText(clean(item.description || "Item"), (s) => regular.widthOfTextAtSize(s, 10), descriptionWidth);
    const rowHeight = lines.length * 14 + 10;
    if (y - rowHeight < MARGIN) {
      page = doc.addPage([pageWidth, pageHeight]);
      y = pageHeight - MARGIN;
      tableHeader();
    }
    const rowTop = y;
    for (const line of lines) {
      text(line, MARGIN, 10);
      y -= 14;
    }
    const afterText = y;
    y = rowTop;
    const quantity = parseQuantity(item.quantity) ?? 0;
    text(String(quantity), columns.qty, 10, { align: "right" });
    text(formatMoney(parseMoney(item.unitPrice) ?? 0, data.currency), columns.price, 10, { align: "right" });
    text(formatMoney(totals.lines[index]?.amount ?? 0, data.currency), columns.amount, 10, { align: "right" });
    y = afterText - 2;
    rule();
    y -= 14;
  });

  // Totals, right-aligned under the table.
  ensureSpace(90);
  const totalRow = (label: string, cents: number, strong = false) => {
    text(label, columns.price, strong ? 12 : 10, { font: strong ? bold : regular, muted: !strong, align: "right" });
    text(formatMoney(cents, data.currency), columns.amount, strong ? 12 : 10, { font: strong ? bold : regular, align: "right" });
    y -= strong ? 20 : 16;
  };
  y -= 4;
  totalRow("Subtotal", totals.subtotal);
  if (data.discountPercent) totalRow(`Discount (${data.discountPercent}%)`, -totals.discount);
  if (data.taxPercent) totalRow(`${data.taxLabel.trim() || "Tax"} (${data.taxPercent}%)`, totals.tax);
  totalRow(`Total (${data.currency})`, totals.total, true);

  if (data.notes.trim()) {
    y -= 12;
    ensureSpace(40);
    text("NOTES", MARGIN, 9, { font: bold, muted: true });
    y -= 15;
    block(data.notes, MARGIN, contentWidth, 10, true);
  }

  return doc.save();
}
