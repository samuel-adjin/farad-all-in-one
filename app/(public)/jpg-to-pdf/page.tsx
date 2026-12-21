import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/shared/ad-slot";
import { ToolStructuredData } from "@/components/shared/tool-structured-data";
import { ROUTES } from "@/config/routes";
import { createPageMetadata } from "@/lib/seo/metadata";
import { JpgToPdfFaq, JpgToPdfHowTo, JpgToPdfRelatedTools, JpgToPdfTool, JPG_TO_PDF_GUIDE } from "@/features/pdf-tools/jpg-to-pdf";

const SEO = {
  title: "JPG to PDF — turn photos and scans into a PDF, free",
  description:
    "Combine JPG and PNG photos and scans into one PDF, in any order, with no loss of quality. Free, no account, and your images never leave your device.",
  path: ROUTES.jpgToPdf,
};

export const metadata: Metadata = createPageMetadata(SEO);

export default function JpgToPdfPage() {
  return (
    <main className="wrap pb-22">
      <ToolStructuredData path={SEO.path} description={SEO.description} guide={JPG_TO_PDF_GUIDE} />
      <div className="mx-auto max-w-[720px] pt-5 pb-4 md:pt-10 md:pb-7">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-sm text-muted-foreground">
          <Link href={ROUTES.tools} className="text-muted-foreground no-underline hover:text-foreground">
            All tools
          </Link>
          <span aria-hidden="true">/</span>
          <span>Convert</span>
        </nav>
        <h1 className="mt-3 mb-0 text-[30px] leading-9 font-semibold tracking-[-0.03em] md:text-h1">JPG to PDF</h1>
        <p className="mt-3 mb-0 max-w-[520px] text-base leading-6 text-muted-foreground md:text-body-lg">
          Turn photos and scans into a single PDF. Free, no account.
        </p>
      </div>

      <JpgToPdfTool />

      <div className="mx-auto grid max-w-[880px] gap-10 pt-12 md:gap-14 md:pt-18">
        <JpgToPdfHowTo />
        <AdSlot />
        <JpgToPdfFaq />
        <JpgToPdfRelatedTools />
      </div>
    </main>
  );
}
