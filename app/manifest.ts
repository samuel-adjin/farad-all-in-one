import type { MetadataRoute } from "next";
import { ROUTES } from "@/config/routes";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE } from "@/lib/seo/site";

// Theme colours match --background and --primary in globals.css.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${SITE_NAME} — ${SITE_TAGLINE}`,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fafaf9",
    theme_color: "#2348d8",
    categories: ["productivity", "utilities"],
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Merge PDF", url: ROUTES.mergePdf },
      { name: "Compress PDF", url: ROUTES.compressPdf },
      { name: "Sign PDF", url: ROUTES.signPdf },
      { name: "Resize image", url: ROUTES.resizeImage },
    ],
    // Android "Share to Inkwell": the service worker receives the file and hands it to the page.
    share_target: {
      action: ROUTES.openShared,
      method: "POST",
      enctype: "multipart/form-data",
      params: { files: [{ name: "file", accept: ["application/pdf", ".pdf", "image/png", "image/jpeg", "image/webp"] }] },
    },
    // Desktop "Open with Inkwell" for installed apps (Chromium).
    file_handlers: [
      {
        action: ROUTES.openShared,
        accept: { "application/pdf": [".pdf"], "image/png": [".png"], "image/jpeg": [".jpg", ".jpeg"], "image/webp": [".webp"] },
      },
    ],
  };
}
