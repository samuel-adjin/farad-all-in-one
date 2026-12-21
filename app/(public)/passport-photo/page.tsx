import type { Metadata } from "next";
import { ToolPage } from "@/components/layouts/tool-page";
import { ROUTES } from "@/config/routes";
import { createPageMetadata } from "@/lib/seo/metadata";
import { LandingLinks } from "@/features/landing-pages";
import { PassportPhotoTool, PASSPORT_PHOTO_GUIDE, PASSPORT_PHOTO_RELATED } from "@/features/image-tools/passport-photo";

const SEO = {
  title: "Passport photo maker — free passport and visa photo online",
  description: "Crop a photo to US, UK, EU, India, Canada and other passport and visa sizes, then download a digital copy and a 4 × 6 in print sheet. Free, and your photo never leaves your device.",
  path: ROUTES.passportPhoto,
};

export const metadata: Metadata = createPageMetadata(SEO);

export default function Page() {
  return (
    <ToolPage
      path={SEO.path}
      name="Passport photo maker"
      description={SEO.description}
      category="Image"
      heading="Passport photo maker"
      intro="Crop your photo to passport and visa sizes and get a print-ready 4 × 6 sheet. Free, no account."
      guide={PASSPORT_PHOTO_GUIDE}
      footer={<LandingLinks family="passport-country" />}
      relatedToolIds={PASSPORT_PHOTO_RELATED}
    >
      <PassportPhotoTool />
    </ToolPage>
  );
}
