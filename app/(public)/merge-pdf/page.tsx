import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/shared/ad-slot";
import { ToolStructuredData } from "@/components/shared/tool-structured-data";
import { ROUTES } from "@/config/routes";
import { createPageMetadata } from "@/lib/seo/metadata";
import { LandingLinks } from "@/features/landing-pages";
import { MergeFaq, MergeHowTo, MergeTool, RelatedTools, MERGE_GUIDE } from "@/features/pdf-tools/merge";

const SEO = {
  title: "Merge PDF — combine PDF files free, in your browser",
  description:
    "Combine PDFs into one file in the order you choose. Free, no account, and your files never leave your device.",
  path: ROUTES.mergePdf,
};

export const metadata: Metadata = createPageMetadata(SEO);

export default function MergePdfPage() {
  return (
    <main className="wrap pb-22">
      <ToolStructuredData path={SEO.path} description={SEO.description} guide={MERGE_GUIDE} />
      <div className="mx-auto max-w-[720px] pt-5 pb-4 md:pt-10 md:pb-7">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-sm text-muted-foreground">
          <Link href={ROUTES.tools} className="text-muted-foreground no-underline hover:text-foreground">
            All tools
          </Link>
          <span aria-hidden="true">/</span>
          <span>Organize</span>
        </nav>
        <h1 className="mt-3 mb-0 text-[30px] leading-9 font-semibold tracking-[-0.03em] md:text-h1">Merge PDF</h1>
        <p className="mt-3 mb-0 max-w-[520px] text-base leading-6 text-muted-foreground md:text-body-lg">
          Combine PDFs into one file, in the order you choose. Free, no account.
        </p>
      </div>

      <MergeTool />

      <div className="mx-auto grid max-w-[880px] gap-10 pt-12 md:gap-14 md:pt-18">
        <MergeHowTo />
        <AdSlot />
        <MergeFaq />
        <LandingLinks family="device" />
        <RelatedTools />
      </div>
    </main>
  );
}
