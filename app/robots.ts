import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/env/site";

export default function robots(): MetadataRoute.Robots {
  const site = getSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private and token-based areas (planned). Robots rules are not access control.
      disallow: ["/api/", "/dashboard", "/sign/", "/admin", "/open"],
    },
    sitemap: new URL("/sitemap.xml", site).toString(),
    host: site.origin,
  };
}
