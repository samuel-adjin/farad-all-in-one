import type { Metadata } from "next";
import { ROUTES } from "@/config/routes";
import { GuidesIndex } from "@/features/guides";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = createPageMetadata({
  title: "Guides — how to merge, compress, sign and resize, step by step",
  description:
    "Practical how-to guides for PDFs, photos, QR codes and invoices: reduce PDF size for email, sign without printing, make a passport photo at home and more.",
  path: ROUTES.guides,
});

export default function GuidesPage() {
  return <GuidesIndex />;
}
