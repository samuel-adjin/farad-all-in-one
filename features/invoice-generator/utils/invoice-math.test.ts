import { describe, expect, it } from "vitest";
import { computeTotals, formatMoney, parseMoney, parsePercent, parseQuantity } from "./invoice-math";

describe("parsing", () => {
  it("parses money into cents", () => {
    expect(parseMoney("1,234.5")).toBe(123450);
    expect(parseMoney("0.07")).toBe(7);
    expect(parseMoney("10")).toBe(1000);
    expect(parseMoney("1.234")).toBeNull();
    expect(parseMoney("-5")).toBeNull();
    expect(parseMoney("abc")).toBeNull();
  });
  it("parses quantities and percentages", () => {
    expect(parseQuantity("1.5")).toBe(1.5);
    expect(parseQuantity("2.0005")).toBeNull();
    expect(parsePercent("")).toBe(0);
    expect(parsePercent("7.5")).toBe(7.5);
    expect(parsePercent("120")).toBeNull();
  });
});

describe("computeTotals", () => {
  const items = [
    { id: "a", description: "Design", quantity: "3", unitPrice: "100.10" },
    { id: "b", description: "Hosting", quantity: "1.5", unitPrice: "19.99" },
  ];

  it("adds lines, then discount, then tax on the discounted amount", () => {
    const totals = computeTotals(items, 10, 20);
    expect(totals.lines).toEqual([
      { id: "a", amount: 30030 },
      { id: "b", amount: 2999 },
    ]);
    expect(totals.subtotal).toBe(33029);
    expect(totals.discount).toBe(3303);
    expect(totals.tax).toBe(5945);
    expect(totals.total).toBe(35671);
  });

  it("treats blank or invalid lines as zero", () => {
    expect(computeTotals([{ id: "x", description: "", quantity: "", unitPrice: "" }], 0, 0).total).toBe(0);
  });
});

describe("formatMoney", () => {
  it("uses symbols the PDF font can draw, and codes otherwise", () => {
    expect(formatMoney(123456, "USD")).toBe("$1,234.56");
    expect(formatMoney(500, "EUR")).toBe("€5.00");
    expect(formatMoney(100000, "NGN")).toBe("NGN 1,000.00");
    expect(formatMoney(-250, "GBP")).toBe("-£2.50");
  });
});

describe("invoice dates", () => {
  it("defaults to today and 30 days after the issue date", async () => {
    const { resolveDates } = await import("../hooks/use-invoice");
    const now = new Date(2026, 11, 20, 23, 30);
    expect(resolveDates("", "", now)).toEqual({ issueDate: "2026-12-20", dueDate: "2027-01-19" });
    expect(resolveDates("2026-02-01", "", now)).toEqual({ issueDate: "2026-02-01", dueDate: "2026-03-03" });
    expect(resolveDates("2026-02-01", "2026-02-15", now)).toEqual({ issueDate: "2026-02-01", dueDate: "2026-02-15" });
  });
});
