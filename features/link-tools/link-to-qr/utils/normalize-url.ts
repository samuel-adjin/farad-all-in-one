export const MAX_URL_LENGTH = 2000;

export type NormalizeUrlResult = { ok: true; url: string } | { ok: false; error: string };

// A scheme is "name:" not followed by a port number, so "example.com:8080" still gets https:// added.
const SCHEME = /^[a-z][a-z\d+.-]*:(?!\d)/i;

/** Accepts http(s) links only; a bare domain like "example.com" gets https://. */
export function normalizeUrl(input: string): NormalizeUrlResult {
  const trimmed = input.trim();
  if (!trimmed) return { ok: false, error: "Enter a link." };
  if (trimmed.length > MAX_URL_LENGTH) {
    return { ok: false, error: `Links can be up to ${MAX_URL_LENGTH} characters.` };
  }

  const candidate = SCHEME.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { ok: false, error: "That doesn’t look like a valid link." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, error: "Only http and https links are supported." };
  }
  if (!parsed.hostname || (!parsed.hostname.includes(".") && parsed.hostname !== "localhost")) {
    return { ok: false, error: "That doesn’t look like a valid link." };
  }

  return { ok: true, url: parsed.href };
}
