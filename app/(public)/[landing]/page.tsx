import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ToolPage } from "@/components/layouts/tool-page";
import { getLandingPage, LANDING_PAGES, LandingLinks, landingPath, LandingTool } from "@/features/landing-pages";
import { createPageMetadata } from "@/lib/seo/metadata";

// Every landing page is prerendered; any other top-level path reaches notFound() below.
export function generateStaticParams() {
  return LANDING_PAGES.map((page) => ({ landing: page.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[landing]">): Promise<Metadata> {
  const page = getLandingPage((await params).landing);
  if (!page) return {};
  return createPageMetadata({ title: page.title, description: page.description, path: landingPath(page) });
}

export default async function LandingRoute({ params }: PageProps<"/[landing]">) {
  const page = getLandingPage((await params).landing);
  if (!page) notFound();
  return (
    <ToolPage
      path={landingPath(page)}
      name={page.name}
      description={page.description}
      category={page.category}
      heading={page.heading}
      intro={page.intro}
      guide={page.guide}
      relatedToolIds={page.related}
      footer={<LandingLinks family={page.family} exceptSlug={page.slug} parent={page.parent} />}
    >
      <LandingTool tool={page.tool} />
    </ToolPage>
  );
}
