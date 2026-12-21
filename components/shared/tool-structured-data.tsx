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
  /** The tool page path; must match a tool's href in config/tools. */
  path: string;
  description: string;
  guide: ToolGuideContent;
};

/** WebApplication, HowTo, FAQPage and BreadcrumbList JSON-LD for a tool page. */
export function ToolStructuredData({ path, description, guide }: ToolStructuredDataProps) {
  const tool = TOOLS.find((item) => item.href === path);
  if (!tool) throw new Error(`No tool is registered for path ${path}`);
  const site = getSiteUrl();
  const url = new URL(path, site).toString();

  return (
    <JsonLd
      data={[
        webApplicationSchema({ name: tool.name, description, url }),
        howToSchema(guide.howToTitle, guide.steps),
        faqSchema(guide.faq),
        breadcrumbSchema([
          { name: "Home", url: site.toString() },
          { name: "All tools", url: new URL(ROUTES.tools, site).toString() },
          { name: tool.name, url },
        ]),
      ]}
    />
  );
}
