import type { Metadata } from "next";
import { ToolPage } from "@/components/layouts/tool-page";
import { ROUTES } from "@/config/routes";
import { createPageMetadata } from "@/lib/seo/metadata";
import { VcardQrTool, VCARD_QR_GUIDE, VCARD_QR_RELATED } from "@/features/link-tools/vcard-qr";

const SEO = {
  title: "Contact QR code generator — vCard QR for business cards, free",
  description: "Create a vCard QR code with your name, phone, email, company and website. Scanning it saves you as a contact. Free, no sign-up, nothing uploaded.",
  path: ROUTES.vcardQr,
};

export const metadata: Metadata = createPageMetadata(SEO);

export default function Page() {
  return (
    <ToolPage
      path={SEO.path}
      name="Contact QR code generator"
      description={SEO.description}
      category="QR codes"
      heading="Contact QR code"
      intro="Turn your contact details into a QR code people scan to save you. Free, no account."
      guide={VCARD_QR_GUIDE}
      relatedToolIds={VCARD_QR_RELATED}
    >
      <VcardQrTool />
    </ToolPage>
  );
}
