import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/shared/ad-slot";
import { ToolStructuredData } from "@/components/shared/tool-structured-data";
import { ROUTES } from "@/config/routes";
import { createPageMetadata } from "@/lib/seo/metadata";
import { LandingLinks } from "@/features/landing-pages";
import { SignFaq, SignHowTo, SignRelatedTools, SignTool, SIGN_GUIDE } from "@/features/pdf-tools/sign";

const SEO = {
  title: "Sign PDF — add your signature free, no account",
  description:
    "Type, draw or upload your signature and place it on any page of a PDF, with the date. Free, no account, and your file never leaves your device.",
  path: ROUTES.signPdf,
};

export const metadata: Metadata = createPageMetadata(SEO);

export default function SignPdfPage() {
  return (
    <main className="wrap pb-22">
      <ToolStructuredData path={SEO.path} description={SEO.description} guide={SIGN_GUIDE} />
      <div className="mx-auto max-w-[1040px] pt-5 pb-4 md:pt-10 md:pb-7">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-sm text-muted-foreground">
          <Link href={ROUTES.tools} className="text-muted-foreground no-underline hover:text-foreground">
            All tools
          </Link>
          <span aria-hidden="true">/</span>
          <span>Sign</span>
        </nav>
        <h1 className="mt-3 mb-0 text-[30px] leading-9 font-semibold tracking-[-0.03em] md:text-h1">Sign a PDF</h1>
        <p className="mt-3 mb-0 max-w-[520px] text-base leading-6 text-muted-foreground md:text-body-lg">
          Add your signature and the date to any page. Free, no account.
        </p>
      </div>

      <SignTool />

      <div className="mx-auto grid max-w-[880px] gap-10 pt-12 md:gap-14 md:pt-18">
        <SignHowTo />
        <AdSlot />
        <SignFaq />
        <LandingLinks family="device" />
        <SignRelatedTools />
      </div>
    </main>
  );
}
