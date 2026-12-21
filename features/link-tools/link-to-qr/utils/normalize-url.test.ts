import { describe, expect, it } from "vitest";
import { MAX_URL_LENGTH, normalizeUrl } from "./normalize-url";

describe("normalizeUrl", () => {
  it("keeps http and https links", () => {
    expect(normalizeUrl("https://example.com/a?b=1")).toEqual({ ok: true, url: "https://example.com/a?b=1" });
    expect(normalizeUrl("  http://example.com  ")).toEqual({ ok: true, url: "http://example.com/" });
  });

  it("adds https to bare domains, including ones with a port", () => {
    expect(normalizeUrl("example.com")).toEqual({ ok: true, url: "https://example.com/" });
    expect(normalizeUrl("example.com:8080/x")).toEqual({ ok: true, url: "https://example.com:8080/x" });
  });

  it("rejects non-web schemes", () => {
    for (const input of ["javascript:alert(1)", "data:text/html,hi", "ftp://example.com", "mailto:a@b.co"]) {
      expect(normalizeUrl(input).ok).toBe(false);
    }
  });

  it("rejects empty, malformed and overlong input", () => {
    expect(normalizeUrl("   ").ok).toBe(false);
    expect(normalizeUrl("not a link").ok).toBe(false);
    expect(normalizeUrl("hello").ok).toBe(false);
    expect(normalizeUrl(`https://example.com/${"a".repeat(MAX_URL_LENGTH)}`).ok).toBe(false);
  });
});
