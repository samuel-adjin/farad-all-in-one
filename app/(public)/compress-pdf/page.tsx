import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/shared/ad-slot";
import { ToolStructuredData } from "@/components/shared/tool-structured-data";
import { ROUTES } from "@/config/routes";
import { createPageMetadata } from "@/lib/seo/metadata";
import { LandingLinks } from "@/features/landing-pages";
import { CompressFaq, CompressHowTo, CompressRelatedTools, CompressTool, COMPRESS_GUIDE } from "@/features/pdf-tools/compress";

const SEO = {
  title: "Compress PDF — shrink a PDF for email free, in your browser",
  description:
    "Make a PDF smaller for email and upload forms. Choose lossless or strong compression. Free, no account, and your file never leaves your device.",
  path: ROUTES.compressPdf,
};

export const metadata: Metadata = createPageMetadata(SEO);

export default function CompressPdfPage() {
  return (
    <main className="wrap pb-22">
      <ToolStructuredData path={SEO.path} description={SEO.description} guide={COMPRESS_GUIDE} />
      <div className="mx-auto max-w-[720px] pt-5 pb-4 md:pt-10 md:pb-7">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-sm text-muted-foreground">
          <Link href={ROUTES.tools} className="text-muted-foreground no-underline hover:text-foreground">
            All tools
          </Link>
          <span aria-hidden="true">/</span>
          <span>Organize</span>
        </nav>
        <h1 className="mt-3 mb-0 text-[30px] leading-9 font-semibold tracking-[-0.03em] md:text-h1">Compress PDF</h1>
        <p className="mt-3 mb-0 max-w-[520px] text-base leading-6 text-muted-foreground md:text-body-lg">
          Shrink a PDF for email and upload. Free, no account.
        </p>
      </div>

      <CompressTool />

      <div className="mx-auto grid max-w-[880px] gap-10 pt-12 md:gap-14 md:pt-18">
        <CompressHowTo />
        <AdSlot />
        <CompressFaq />
        <LandingLinks family="compress-size" />
        <CompressRelatedTools />
      </div>
    </main>
  );
}
