import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/shared/ad-slot";
import { ROUTES } from "@/config/routes";
import { RotateFaq, RotateHowTo, RotateRelatedTools, RotateTool } from "@/features/pdf-tools/rotate";

export const metadata: Metadata = {
  title: "Rotate PDF pages — fix sideways scans free, in your browser",
  description:
    "Turn single pages or a whole PDF left or right to fix sideways and upside-down scans. Free, no account, and your file never leaves your device.",
  alternates: { canonical: ROUTES.rotatePdf },
};

export default function RotatePdfPage() {
  return (
    <main className="wrap pb-22">
      <div className="mx-auto max-w-[720px] pt-5 pb-4 md:pt-10 md:pb-7">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-sm text-muted-foreground">
          <Link href={ROUTES.tools} className="text-muted-foreground no-underline hover:text-foreground">
            All tools
          </Link>
          <span aria-hidden="true">/</span>
          <span>Organize</span>
        </nav>
        <h1 className="mt-3 mb-0 text-[30px] leading-9 font-semibold tracking-[-0.03em] md:text-h1">Rotate PDF pages</h1>
        <p className="mt-3 mb-0 max-w-[520px] text-base leading-6 text-muted-foreground md:text-body-lg">
          Fix sideways scans by turning pages left or right. Free, no account.
        </p>
      </div>

      <RotateTool />

      <div className="mx-auto grid max-w-[880px] gap-10 pt-12 md:gap-14 md:pt-18">
        <RotateHowTo />
        <AdSlot />
        <RotateFaq />
        <RotateRelatedTools />
      </div>
    </main>
  );
}
