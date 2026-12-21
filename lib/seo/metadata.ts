import type { Metadata } from "next";
import { OG_IMAGE, SITE_NAME } from "./site";

type PageMetadataInput = {
  title: string;
  description: string;
  /** Site-relative path, e.g. "/merge-pdf". Resolved against metadataBase. */
  path: string;
};

/**
 * Builds page metadata with canonical, Open Graph and Twitter fields.
 * Next.js replaces (rather than merges) nested openGraph objects, so each page
 * must restate them to get its own title and URL in link previews.
 */
export function createPageMetadata({ title, description, path }: PageMetadataInput): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US", title, description, url: path, images: [OG_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE.url] },
  };
}
