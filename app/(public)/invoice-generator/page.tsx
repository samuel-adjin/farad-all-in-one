import type { Metadata } from "next";
import { ToolPage } from "@/components/layouts/tool-page";
import { ROUTES } from "@/config/routes";
import { createPageMetadata } from "@/lib/seo/metadata";
import { InvoiceGeneratorTool, INVOICE_GUIDE, INVOICE_RELATED } from "@/features/invoice-generator";

const SEO = {
  title: "Free invoice generator — make an invoice PDF online",
  description: "Create a professional invoice PDF in a minute: line items, discount, tax and 12 currencies. Free, no sign-up, no watermark, and your details are never uploaded.",
  path: ROUTES.invoiceGenerator,
};

export const metadata: Metadata = createPageMetadata(SEO);

export default function Page() {
  return (
    <ToolPage
      path={SEO.path}
      name="Invoice generator"
      description={SEO.description}
      category="Create"
      heading="Invoice generator"
      intro="Fill in the details and download a clean invoice PDF. Free, no account, no watermark."
      guide={INVOICE_GUIDE}
      relatedToolIds={INVOICE_RELATED}
    >
      <InvoiceGeneratorTool />
    </ToolPage>
  );
}
