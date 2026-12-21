import type { Metadata } from "next";
import Link from "next/link";
import { AdSlot } from "@/components/shared/ad-slot";
import { ToolStructuredData } from "@/components/shared/tool-structured-data";
import { ROUTES } from "@/config/routes";
import { createPageMetadata } from "@/lib/seo/metadata";
import { EditFaq, EditHowTo, EditRelatedTools, EditTool, EDIT_GUIDE } from "@/features/pdf-tools/edit";

const SEO = {
  title: "Edit PDF — change text and images free, in your browser",
  description:
    "Retype lines of text, replace or remove images, and add new pictures to a PDF. Free, no account, and your file never leaves your device.",
  path: ROUTES.editPdf,
};

export const metadata: Metadata = createPageMetadata(SEO);

export default function EditPdfPage() {
  return (
    <main className="wrap pb-22">
      <ToolStructuredData path={SEO.path} description={SEO.description} guide={EDIT_GUIDE} />
      <div className="mx-auto max-w-[880px] pt-5 pb-4 md:pt-10 md:pb-7">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-sm text-muted-foreground">
          <Link href={ROUTES.tools} className="text-muted-foreground no-underline hover:text-foreground">
            All tools
          </Link>
          <span aria-hidden="true">/</span>
          <span>Edit</span>
        </nav>
        <h1 className="mt-3 mb-0 text-[30px] leading-9 font-semibold tracking-[-0.03em] md:text-h1">Edit PDF</h1>
        <p className="mt-3 mb-0 max-w-[560px] text-base leading-6 text-muted-foreground md:text-body-lg">
          Change text, replace or remove images, and add new ones. Free, no account.
        </p>
      </div>

      <EditTool />

      <div className="mx-auto grid max-w-[880px] gap-10 pt-12 md:gap-14 md:pt-18">
        <EditHowTo />
        <AdSlot />
        <EditFaq />
        <EditRelatedTools />
      </div>
    </main>
  );
}
