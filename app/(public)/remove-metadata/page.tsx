import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/shared/ad-slot";
import { ToolStructuredData } from "@/components/shared/tool-structured-data";
import { ROUTES } from "@/config/routes";
import { createPageMetadata } from "@/lib/seo/metadata";
import { RemoveMetadataFaq, RemoveMetadataHowTo, RemoveMetadataRelatedTools, RemoveMetadataTool, REMOVE_METADATA_GUIDE } from "@/features/pdf-tools/remove-metadata";

const SEO = {
  title: "Remove PDF metadata — strip author and history, free",
  description:
    "Remove the author, dates, software, XMP metadata and hidden edit history from a PDF. Free, no account, and your file never leaves your device.",
  path: ROUTES.removeMetadata,
};

export const metadata: Metadata = createPageMetadata(SEO);

export default function RemoveMetadataPage() {
  return (
    <main className="wrap pb-22">
      <ToolStructuredData path={SEO.path} description={SEO.description} guide={REMOVE_METADATA_GUIDE} />
      <div className="mx-auto max-w-[720px] pt-5 pb-4 md:pt-10 md:pb-7">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-sm text-muted-foreground">
          <Link href={ROUTES.tools} className="text-muted-foreground no-underline hover:text-foreground">
            All tools
          </Link>
          <span aria-hidden="true">/</span>
          <span>Secure</span>
        </nav>
        <h1 className="mt-3 mb-0 text-[30px] leading-9 font-semibold tracking-[-0.03em] md:text-h1">Remove PDF metadata</h1>
        <p className="mt-3 mb-0 max-w-[520px] text-base leading-6 text-muted-foreground md:text-body-lg">
          See the author, dates and edit history hidden in your PDF, then download a clean copy. Free, no account.
        </p>
      </div>

      <RemoveMetadataTool />

      <div className="mx-auto grid max-w-[880px] gap-10 pt-12 md:gap-14 md:pt-18">
        <RemoveMetadataHowTo />
        <AdSlot />
        <RemoveMetadataFaq />
        <RemoveMetadataRelatedTools />
      </div>
    </main>
  );
}
