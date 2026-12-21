import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/shared/ad-slot";
import { ToolStructuredData } from "@/components/shared/tool-structured-data";
import { ROUTES } from "@/config/routes";
import { createPageMetadata } from "@/lib/seo/metadata";
import { PageNumbersFaq, PageNumbersHowTo, PageNumbersRelatedTools, PageNumbersTool, PAGE_NUMBERS_GUIDE } from "@/features/pdf-tools/page-numbers";

const SEO = {
  title: "Add page numbers to PDF — simple or Bates numbering, free",
  description:
    "Number PDF pages with “Page 1 of 9” or Bates labels like ACME000001. Choose position and page range. Free, no account, and your file never leaves your device.",
  path: ROUTES.pageNumbers,
};

export const metadata: Metadata = createPageMetadata(SEO);

export default function PageNumbersPage() {
  return (
    <main className="wrap pb-22">
      <ToolStructuredData path={SEO.path} description={SEO.description} guide={PAGE_NUMBERS_GUIDE} />
      <div className="mx-auto max-w-[720px] pt-5 pb-4 md:pt-10 md:pb-7">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-sm text-muted-foreground">
          <Link href={ROUTES.tools} className="text-muted-foreground no-underline hover:text-foreground">
            All tools
          </Link>
          <span aria-hidden="true">/</span>
          <span>Edit</span>
        </nav>
        <h1 className="mt-3 mb-0 text-[30px] leading-9 font-semibold tracking-[-0.03em] md:text-h1">Add page numbers to a PDF</h1>
        <p className="mt-3 mb-0 max-w-[520px] text-base leading-6 text-muted-foreground md:text-body-lg">
          Add simple or Bates page numbers in the spot you choose. Free, no account.
        </p>
      </div>

      <PageNumbersTool />

      <div className="mx-auto grid max-w-[880px] gap-10 pt-12 md:gap-14 md:pt-18">
        <PageNumbersHowTo />
        <AdSlot />
        <PageNumbersFaq />
        <PageNumbersRelatedTools />
      </div>
    </main>
  );
}
