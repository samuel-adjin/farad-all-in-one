import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/shared/json-ld";
import { getGuide, GuideArticle, guidePath, GUIDES } from "@/features/guides";
import { getSiteUrl } from "@/lib/env/site";
import { createPageMetadata } from "@/lib/seo/metadata";
import { articleSchema, breadcrumbSchema } from "@/lib/seo/schema";
import { SITE_NAME } from "@/lib/seo/site";
import { ROUTES } from "@/config/routes";

export function generateStaticParams() {
  return GUIDES.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  const guide = getGuide((await params).slug);
  if (!guide) return {};
  return createPageMetadata({ title: guide.title, description: guide.description, path: guidePath(guide) });
}

export default async function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();
  const site = getSiteUrl();
  const url = new URL(guidePath(guide), site).toString();
  return (
    <>
      <JsonLd
        data={[
          articleSchema({
            headline: guide.title,
            description: guide.description,
            url,
            dateModified: guide.updated,
            publisherName: SITE_NAME,
            publisherUrl: site.toString(),
          }),
          breadcrumbSchema([
            { name: "Home", url: site.toString() },
            { name: "Guides", url: new URL(ROUTES.guides, site).toString() },
            { name: guide.title, url },
          ]),
        ]}
      />
      <GuideArticle guide={guide} />
    </>
  );
}
