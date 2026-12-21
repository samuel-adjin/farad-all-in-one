import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/shared/ad-slot";
import { ToolStructuredData } from "@/components/shared/tool-structured-data";
import { ROUTES } from "@/config/routes";
import { createPageMetadata } from "@/lib/seo/metadata";
import { FillSignFaq, FillSignHowTo, FillSignRelatedTools, FillSignTool, FILL_SIGN_GUIDE } from "@/features/pdf-tools/fill-sign";

const SEO = {
  title: "Fill & sign PDF forms — free, no account",
  description:
    "Fill in PDF form fields, tick boxes and add your signature and the date. Free, no account, and your file never leaves your device.",
  path: ROUTES.fillSign,
};

export const metadata: Metadata = createPageMetadata(SEO);

export default function FillSignPage() {
  return (
    <main className="wrap pb-22">
      <ToolStructuredData path={SEO.path} description={SEO.description} guide={FILL_SIGN_GUIDE} />
      <div className="mx-auto max-w-[1040px] pt-5 pb-4 md:pt-10 md:pb-7">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-sm text-muted-foreground">
          <Link href={ROUTES.tools} className="text-muted-foreground no-underline hover:text-foreground">
            All tools
          </Link>
          <span aria-hidden="true">/</span>
          <span>Sign</span>
        </nav>
        <h1 className="mt-3 mb-0 text-[30px] leading-9 font-semibold tracking-[-0.03em] md:text-h1">Fill &amp; sign a PDF form</h1>
        <p className="mt-3 mb-0 max-w-[520px] text-base leading-6 text-muted-foreground md:text-body-lg">
          Complete form fields, then sign and date. Free, no account.
        </p>
      </div>

      <FillSignTool />

      <div className="mx-auto grid max-w-[880px] gap-10 pt-12 md:gap-14 md:pt-18">
        <FillSignHowTo />
        <AdSlot />
        <FillSignFaq />
        <FillSignRelatedTools />
      </div>
    </main>
  );
}
