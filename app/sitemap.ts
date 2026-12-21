import type { MetadataRoute } from "next";
import { ROUTES } from "@/config/routes";
import { TOOLS } from "@/config/tools";
import { getSiteUrl } from "@/lib/env/site";

/** Home plus every live tool page, derived from config so new tools are listed automatically. */
export default function sitemap(): MetadataRoute.Sitemap {
  const site = getSiteUrl();
  const toolPaths = TOOLS.flatMap((tool) => (tool.href ? [tool.href] : []));
  return [
    { url: new URL(ROUTES.home, site).toString(), changeFrequency: "weekly", priority: 1 },
    ...toolPaths.map((path) => ({
      url: new URL(path, site).toString(),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
