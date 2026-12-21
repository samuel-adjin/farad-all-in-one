import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { makeTextSanitizer, renderInvoice, wrapText, type InvoiceData } from "./render-invoice";

const base: InvoiceData = {
  from: { name: "Studio Example", details: "1 Sample Street\nSpringfield" },
  billTo: { name: "Client Co", details: "billing@example.com" },
  number: "INV-001",
  issueDate: "2026-12-01",
  dueDate: "2026-12-31",
  currency: "USD",
  items: [{ id: "1", description: "Website design", quantity: "1", unitPrice: "1200" }],
  discountPercent: 0,
  taxPercent: 10,
  taxLabel: "VAT",
  notes: "Thanks for your business.",
  pageSize: "a4",
};

describe("renderInvoice", () => {
  it("produces a valid A4 PDF titled with the invoice number", async () => {
    const doc = await PDFDocument.load(await renderInvoice(base));
    expect(doc.getPageCount()).toBe(1);
    expect(Math.round(doc.getPage(0).getWidth())).toBe(595);
    expect(doc.getTitle()).toBe("Invoice INV-001");
  });

  it("adds pages for long item lists and survives characters the font can't draw", async () => {
    const items = Array.from({ length: 80 }, (_, i) => ({ id: String(i), description: `Item ${i} — 日本語 ✓`, quantity: "2", unitPrice: "3.50" }));
    const doc = await PDFDocument.load(await renderInvoice({ ...base, items, currency: "NGN", pageSize: "letter" }));
    expect(doc.getPageCount()).toBeGreaterThan(1);
    expect(Math.round(doc.getPage(0).getWidth())).toBe(612);
  });
});

describe("text helpers", () => {
  it("replaces characters the font can't encode", () => {
    const clean = makeTextSanitizer({
      encodeText: (text: string) => {
        if (/[^\x20-\x7e]/.test(text)) throw new Error("unsupported");
        return undefined as never;
      },
    });
    expect(clean("Café ✓\nok")).toBe("Caf? ?\nok");
  });

  it("wraps on words and splits words longer than a line", () => {
    const measure = (value: string) => value.length;
    expect(wrapText("one two three", measure, 7)).toEqual(["one two", "three"]);
    expect(wrapText("abcdefghij", measure, 4)).toEqual(["abcd", "efgh", "ij"]);
    expect(wrapText("a\n\nb", measure, 10)).toEqual(["a", "", "b"]);
  });
});
