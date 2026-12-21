/** Invoice arithmetic in integer minor units (cents), so totals never drift from rounding. */

export type LineItem = { id: string; description: string; quantity: string; unitPrice: string };

export type InvoiceTotals = {
  lines: { id: string; amount: number }[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
};

/** "1,234.5" → 123450 cents; null for anything that isn't a plain non-negative amount. */
export function parseMoney(input: string): number | null {
  const cleaned = input.replace(/[,\s]/g, "");
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const [whole = "0", fraction = ""] = cleaned.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

/** Quantities may have up to three decimals, e.g. 1.5 hours. */
export function parseQuantity(input: string): number | null {
  const cleaned = input.replace(/\s/g, "");
  if (!/^\d+(\.\d{0,3})?$/.test(cleaned)) return null;
  return Number(cleaned);
}

/** A percentage between 0 and 100 with up to three decimals. */
export function parsePercent(input: string): number | null {
  if (!input.trim()) return 0;
  const value = parseQuantity(input);
  return value !== null && value <= 100 ? value : null;
}

export function lineAmount(quantity: number, unitPriceCents: number): number {
  return Math.round(quantity * unitPriceCents);
}

export function computeTotals(items: readonly LineItem[], discountPercent: number, taxPercent: number): InvoiceTotals {
  const lines = items.map((item) => ({
    id: item.id,
    amount: lineAmount(parseQuantity(item.quantity) ?? 0, parseMoney(item.unitPrice) ?? 0),
  }));
  const subtotal = lines.reduce((sum, line) => sum + line.amount, 0);
  const discount = Math.round((subtotal * discountPercent) / 100);
  // Tax applies after the discount, as on most invoices.
  const tax = Math.round(((subtotal - discount) * taxPercent) / 100);
  return { lines, subtotal, discount, tax, total: subtotal - discount + tax };
}

export const CURRENCIES = [
  { code: "USD", label: "US dollar" },
  { code: "EUR", label: "Euro" },
  { code: "GBP", label: "British pound" },
  { code: "CAD", label: "Canadian dollar" },
  { code: "AUD", label: "Australian dollar" },
  { code: "NGN", label: "Nigerian naira" },
  { code: "INR", label: "Indian rupee" },
  { code: "ZAR", label: "South African rand" },
  { code: "KES", label: "Kenyan shilling" },
  { code: "GHS", label: "Ghanaian cedi" },
  { code: "JPY", label: "Japanese yen" },
  { code: "CHF", label: "Swiss franc" },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

/** Symbols the PDF's standard font can draw; other currencies use their code, e.g. "NGN 1,000.00". */
const PDF_SAFE_SYMBOLS: Partial<Record<CurrencyCode, string>> = { USD: "$", EUR: "€", GBP: "£", JPY: "¥" };

export function formatMoney(cents: number, currency: CurrencyCode): string {
  const amount = (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const symbol = PDF_SAFE_SYMBOLS[currency];
  const sign = cents < 0 ? "-" : "";
  const absolute = amount.replace("-", "");
  return symbol ? `${sign}${symbol}${absolute}` : `${sign}${currency} ${absolute}`;
}
