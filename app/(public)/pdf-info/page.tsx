import type { Metadata } from "next";
import { ToolPage } from "@/components/layouts/tool-page";
import { ROUTES } from "@/config/routes";
import { createPageMetadata } from "@/lib/seo/metadata";
import { PdfInfoTool, PDF_INFO_GUIDE, PDF_INFO_RELATED } from "@/features/pdf-tools/pdf-info";

const SEO = {
  title: "PDF info — count pages and see PDF properties, free",
  description: "Check how many pages a PDF has, its page sizes, PDF version, form fields, author and dates. Free, no sign-up, and your file never leaves your device.",
  path: ROUTES.pdfInfo,
};

export const metadata: Metadata = createPageMetadata(SEO);

export default function Page() {
  return (
    <ToolPage
      path={SEO.path}
      name="PDF info"
      description={SEO.description}
      category="Organize"
      heading="PDF info"
      intro="See a PDF’s page count, page sizes, version, form fields and metadata. Free, no account."
      guide={PDF_INFO_GUIDE}
      relatedToolIds={PDF_INFO_RELATED}
    >
      <PdfInfoTool />
    </ToolPage>
  );
}
