import type { Metadata } from "next";
import { ToolPage } from "@/components/layouts/tool-page";
import { ROUTES } from "@/config/routes";
import { createPageMetadata } from "@/lib/seo/metadata";
import { SignatureMakerTool, SIGNATURE_MAKER_GUIDE, SIGNATURE_MAKER_RELATED } from "@/features/image-tools/signature-maker";

const SEO = {
  title: "Signature maker — create a signature online, free PNG",
  description: "Make a handwritten-style signature by typing or drawing, then download a transparent PNG for documents and emails. Free, no sign-up, nothing uploaded.",
  path: ROUTES.signatureMaker,
};

export const metadata: Metadata = createPageMetadata(SEO);

export default function Page() {
  return (
    <ToolPage
      path={SEO.path}
      name="Signature maker"
      description={SEO.description}
      category="Create"
      heading="Signature maker"
      intro="Type or draw your signature and download it as a transparent PNG. Free, no account."
      guide={SIGNATURE_MAKER_GUIDE}
      relatedToolIds={SIGNATURE_MAKER_RELATED}
    >
      <SignatureMakerTool />
    </ToolPage>
  );
}
