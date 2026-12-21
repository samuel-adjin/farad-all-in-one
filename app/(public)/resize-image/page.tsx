import type { Metadata } from "next";
import { ToolPage } from "@/components/layouts/tool-page";
import { ROUTES } from "@/config/routes";
import { createPageMetadata } from "@/lib/seo/metadata";
import { LandingLinks } from "@/features/landing-pages";
import { ResizeImageTool, RESIZE_IMAGE_GUIDE, RESIZE_IMAGE_RELATED } from "@/features/image-tools/resize-image";

const SEO = {
  title: "Resize image — reduce photo size in KB or pixels, free",
  description: "Resize JPG, PNG or WebP images to exact pixel dimensions or under a file size like 20 KB, 50 KB or 100 KB. Free, no sign-up, and your photo never leaves your device.",
  path: ROUTES.resizeImage,
};

export const metadata: Metadata = createPageMetadata(SEO);

export default function Page() {
  return (
    <ToolPage
      path={SEO.path}
      name="Resize image"
      description={SEO.description}
      category="Image"
      heading="Resize image"
      intro="Resize to exact pixels or shrink under 20 KB, 50 KB or any size you need. Free, no account."
      guide={RESIZE_IMAGE_GUIDE}
      footer={<LandingLinks family="resize-size" />}
      relatedToolIds={RESIZE_IMAGE_RELATED}
    >
      <ResizeImageTool />
    </ToolPage>
  );
}
