import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/shared/ad-slot";
import { ToolStructuredData } from "@/components/shared/tool-structured-data";
import { ROUTES } from "@/config/routes";
import { createPageMetadata } from "@/lib/seo/metadata";
import { AnnotateFaq, AnnotateHowTo, AnnotateRelatedTools, AnnotateTool, ANNOTATE_GUIDE } from "@/features/pdf-tools/annotate";

const SEO = {
  title: "Annotate PDF — highlight, comment and draw, free",
  description:
    "Highlight text, add comments and draw on a PDF. Saved as standard annotations that open in any reader. Free, no account, and your file never leaves your device.",
  path: ROUTES.annotatePdf,
};

export const metadata: Metadata = createPageMetadata(SEO);

export default function AnnotatePdfPage() {
  return (
    <main className="wrap pb-22">
      <ToolStructuredData path={SEO.path} description={SEO.description} guide={ANNOTATE_GUIDE} />
      <div className="mx-auto max-w-[1040px] pt-5 pb-4 md:pt-10 md:pb-7">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-sm text-muted-foreground">
          <Link href={ROUTES.tools} className="text-muted-foreground no-underline hover:text-foreground">
            All tools
          </Link>
          <span aria-hidden="true">/</span>
          <span>Edit</span>
        </nav>
        <h1 className="mt-3 mb-0 text-[30px] leading-9 font-semibold tracking-[-0.03em] md:text-h1">Annotate a PDF</h1>
        <p className="mt-3 mb-0 max-w-[520px] text-base leading-6 text-muted-foreground md:text-body-lg">
          Highlight text, leave comments and draw on the pages. Free, no account.
        </p>
      </div>

      <AnnotateTool />

      <div className="mx-auto grid max-w-[880px] gap-10 pt-12 md:gap-14 md:pt-18">
        <AnnotateHowTo />
        <AdSlot />
        <AnnotateFaq />
        <AnnotateRelatedTools />
      </div>
    </main>
  );
}
