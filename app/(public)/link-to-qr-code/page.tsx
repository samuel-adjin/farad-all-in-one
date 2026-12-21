import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/shared/ad-slot";
import { ROUTES } from "@/config/routes";
import { LinkToQrFaq, LinkToQrHowTo, LinkToQrRelatedTools, LinkToQrTool } from "@/features/link-tools/link-to-qr";

export const metadata: Metadata = {
  title: "Link to QR code — free QR code generator for any URL",
  description:
    "Turn any link into a QR code you can download as PNG or SVG. Free, no account, codes never expire, and your link never leaves your device.",
  alternates: { canonical: ROUTES.linkToQr },
};

export default function LinkToQrPage() {
  return (
    <main className="wrap pb-22">
      <div className="mx-auto max-w-[720px] pt-5 pb-4 md:pt-10 md:pb-7">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-sm text-muted-foreground">
          <Link href={ROUTES.tools} className="text-muted-foreground no-underline hover:text-foreground">
            All tools
          </Link>
          <span aria-hidden="true">/</span>
          <span>Links</span>
        </nav>
        <h1 className="mt-3 mb-0 text-[30px] leading-9 font-semibold tracking-[-0.03em] md:text-h1">Link to QR code</h1>
        <p className="mt-3 mb-0 max-w-[520px] text-base leading-6 text-muted-foreground md:text-body-lg">
          Turn any link into a scannable QR code. Free, no account.
        </p>
      </div>

      <LinkToQrTool />

      <div className="mx-auto grid max-w-[880px] gap-10 pt-12 md:gap-14 md:pt-18">
        <LinkToQrHowTo />
        <AdSlot />
        <LinkToQrFaq />
        <LinkToQrRelatedTools />
      </div>
    </main>
  );
}
