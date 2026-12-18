import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/shared/ad-slot";
import { ROUTES } from "@/config/routes";
import { ReorderFaq, ReorderHowTo, ReorderRelatedTools, ReorderTool } from "@/features/pdf-tools/reorder";

export const metadata: Metadata = {
  title: "Reorder PDF pages — drag pages into place free, in your browser",
  description:
    "Rearrange the pages of a PDF by dragging them into a new order, or reverse it in one click. Free, no account, and your file never leaves your device.",
  alternates: { canonical: ROUTES.reorderPdf },
};

export default function ReorderPdfPage() {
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
        <h1 className="mt-3 mb-0 text-[30px] leading-9 font-semibold tracking-[-0.03em] md:text-h1">Reorder PDF pages</h1>
        <p className="mt-3 mb-0 max-w-[520px] text-base leading-6 text-muted-foreground md:text-body-lg">
          Drag pages into the order you need. Free, no account.
        </p>
      </div>

      <ReorderTool />

      <div className="mx-auto grid max-w-[880px] gap-10 pt-12 md:gap-14 md:pt-18">
        <ReorderHowTo />
        <AdSlot />
        <ReorderFaq />
        <ReorderRelatedTools />
      </div>
    </main>
  );
}
