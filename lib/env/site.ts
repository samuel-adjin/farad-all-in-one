const DEFAULT_SITE_URL = "http://localhost:3000";

/** Public origin used for canonical URLs. Validated so a typo fails loudly at build time. */
export function getSiteUrl(): URL {
  const raw = process.env.SITE_URL ?? DEFAULT_SITE_URL;
  try {
    return new URL(raw);
  } catch {
    throw new Error(`SITE_URL is not a valid URL: ${raw}`);
  }
}
