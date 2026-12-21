import { describe, expect, it } from "vitest";
import { TOOLS } from "@/config/tools";
import { GUIDES, guidePath } from "@/features/guides";
import { LANDING_PAGES, landingPath } from "@/features/landing-pages";
import sitemap from "./sitemap";

describe("sitemap", () => {
  const paths = sitemap().map((entry) => new URL(entry.url).pathname);

  it("lists the home page and every tool, landing page and guide as absolute URLs", () => {
    expect(paths).toContain("/");
    expect(paths).toContain("/guides");
    for (const tool of TOOLS) if (tool.href) expect(paths).toContain(tool.href);
    for (const page of LANDING_PAGES) expect(paths).toContain(landingPath(page));
    for (const guide of GUIDES) expect(paths).toContain(guidePath(guide));
  });

  it("has no duplicate URLs", () => {
    expect(new Set(paths).size).toBe(paths.length);
  });
});
