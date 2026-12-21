import { describe, expect, it } from "vitest";
import { ROUTES } from "@/config/routes";
import { LANDING_PAGES } from "./registry";

describe("landing pages", () => {
  it("have unique slugs that never clash with a fixed route", () => {
    const slugs = LANDING_PAGES.map((page) => page.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const fixed = new Set(Object.values(ROUTES).map((route) => route.replace(/^\/|#.*$/g, "")));
    for (const slug of slugs) expect(fixed.has(slug)).toBe(false);
  });

  it("have unique titles and descriptions, so search engines don't see duplicates", () => {
    expect(new Set(LANDING_PAGES.map((page) => page.title)).size).toBe(LANDING_PAGES.length);
    expect(new Set(LANDING_PAGES.map((page) => page.description)).size).toBe(LANDING_PAGES.length);
  });

  it("keep titles and descriptions within what search results display", () => {
    for (const page of LANDING_PAGES) {
      expect(page.title.length, page.slug).toBeLessThanOrEqual(70);
      expect(page.description.length, page.slug).toBeLessThanOrEqual(170);
    }
  });
});
