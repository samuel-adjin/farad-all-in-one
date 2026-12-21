import { TOOLS } from "@/config/tools";
import { ROUTES } from "@/config/routes";
import { getSiteUrl } from "@/lib/env/site";
import { breadcrumbSchema, faqSchema, howToSchema, webApplicationSchema, type FaqItem, type HowToStep } from "@/lib/seo/schema";
import { JsonLd } from "./json-ld";

export type ToolGuideContent = {
  howToTitle: string;
  steps: readonly HowToStep[];
  faq: readonly FaqItem[];
};

type ToolStructuredDataProps = {
  /** The page path. Tool pages match a tool's href in config/tools. */
  path: string;
  /** Required for pages that are not a registered tool, such as landing pages. */
  name?: string;
  description: string;
  guide: ToolGuideContent;
};

/** WebApplication, HowTo, FAQPage and BreadcrumbList JSON-LD for a tool page. */
export function ToolStructuredData({ path, name, description, guide }: ToolStructuredDataProps) {
  const appName = name ?? TOOLS.find((item) => item.href === path)?.name;
  if (!appName) throw new Error(`No tool is registered for path ${path}; pass a name`);
  const site = getSiteUrl();
  const url = new URL(path, site).toString();

  return (
    <JsonLd
      data={[
        webApplicationSchema({ name: appName, description, url }),
        howToSchema(guide.howToTitle, guide.steps),
        faqSchema(guide.faq),
        breadcrumbSchema([
          { name: "Home", url: site.toString() },
          { name: "All tools", url: new URL(ROUTES.tools, site).toString() },
          { name: appName, url },
        ]),
      ]}
    />
  );
}
