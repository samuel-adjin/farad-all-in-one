import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/shared/ad-slot";
import { ROUTES } from "@/config/routes";
import { AddTextFaq, AddTextHowTo, AddTextRelatedTools, EditTool } from "@/features/pdf-tools/edit";

export const metadata: Metadata = {
  title: "Add text to PDF — type anywhere on a page, free",
  description:
    "Click anywhere on a PDF and type. Choose the font, size and colour, then download. Free, no account, and your file never leaves your device.",
  alternates: { canonical: ROUTES.addText },
};

export default function AddTextPage() {
  return (
    <main className="wrap pb-22">
      <div className="mx-auto max-w-[880px] pt-5 pb-4 md:pt-10 md:pb-7">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-sm text-muted-foreground">
          <Link href={ROUTES.tools} className="text-muted-foreground no-underline hover:text-foreground">
            All tools
          </Link>
          <span aria-hidden="true">/</span>
          <span>Edit</span>
        </nav>
        <h1 className="mt-3 mb-0 text-[30px] leading-9 font-semibold tracking-[-0.03em] md:text-h1">Add text to PDF</h1>
        <p className="mt-3 mb-0 max-w-[560px] text-base leading-6 text-muted-foreground md:text-body-lg">
          Type anywhere on a page: fill in forms, label scans or add notes. Free, no account.
        </p>
      </div>

      <EditTool initialTool="add-text" choosePrompt="Choose the PDF to add text to" />

      <div className="mx-auto grid max-w-[880px] gap-10 pt-12 md:gap-14 md:pt-18">
        <AddTextHowTo />
        <AdSlot />
        <AddTextFaq />
        <AddTextRelatedTools />
      </div>
    </main>
  );
}
