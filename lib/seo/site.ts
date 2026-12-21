/** Brand facts shared by metadata, structured data and the OG image. */
export const SITE_NAME = "Inkwell";
export const SITE_TAGLINE = "Free PDF tools that run in your browser";
export const SITE_DESCRIPTION =
  "Merge, split, compress, convert, edit and sign PDFs for free, with no sign-up. Every tool runs on your device, so your files are never uploaded.";

/** The generated app/opengraph-image route, referenced explicitly because page-level openGraph replaces the inherited image. */
export const OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: `${SITE_NAME} — ${SITE_TAGLINE}` };
