import { describe, expect, it } from "vitest";
import { TOOLS } from "@/config/tools";
import sitemap from "./sitemap";

describe("sitemap", () => {
  it("lists the home page and every tool page as absolute URLs", () => {
    const urls = sitemap().map((entry) => new URL(entry.url).pathname);
    expect(urls).toContain("/");
    for (const tool of TOOLS) {
      if (tool.href) expect(urls).toContain(tool.href);
    }
  });
});
