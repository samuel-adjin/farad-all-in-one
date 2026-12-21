import type { MetadataRoute } from "next";
import { ROUTES } from "@/config/routes";
import { TOOLS } from "@/config/tools";
import { GUIDES, guidePath } from "@/features/guides";
import { LANDING_PAGES, landingPath } from "@/features/landing-pages";
import { getSiteUrl } from "@/lib/env/site";

/** Every public page, derived from config and registries so new pages are listed automatically. */
export default function sitemap(): MetadataRoute.Sitemap {
  const site = getSiteUrl();
  const entry = (path: string, priority: number, changeFrequency: "weekly" | "monthly") => ({
    url: new URL(path, site).toString(),
    changeFrequency,
    priority,
  });
  return [
    entry(ROUTES.home, 1, "weekly"),
    ...TOOLS.flatMap((tool) => (tool.href ? [entry(tool.href, 0.8, "monthly")] : [])),
    ...LANDING_PAGES.map((page) => entry(landingPath(page), 0.7, "monthly")),
    entry(ROUTES.guides, 0.6, "weekly"),
    ...GUIDES.map((guide) => entry(guidePath(guide), 0.6, "monthly")),
  ];
}
