import type { Metadata } from "next";
import { JsonLd } from "@/components/shared/json-ld";
import { Hero } from "@/features/home/components/hero";
import { PrivacySection } from "@/features/home/components/privacy-section";
import { ToolsGrid } from "@/features/home/components/tools-grid";
import { ROUTES } from "@/config/routes";
import { getSiteUrl } from "@/lib/env/site";
import { websiteSchema } from "@/lib/seo/schema";
import { OG_IMAGE, SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo/site";

const TITLE = `Free PDF tools: merge, split, compress, edit and sign PDFs — ${SITE_NAME}`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: SITE_DESCRIPTION,
  alternates: { canonical: ROUTES.home },
  openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US", title: TITLE, description: SITE_DESCRIPTION, url: ROUTES.home, images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", title: TITLE, description: SITE_DESCRIPTION, images: [OG_IMAGE.url] },
};

export default function HomePage() {
  return (
    <main>
      <JsonLd data={websiteSchema({ name: SITE_NAME, description: SITE_DESCRIPTION, url: getSiteUrl().toString() })} />
      <Hero />
      <ToolsGrid />
      <PrivacySection />
    </main>
  );
}
