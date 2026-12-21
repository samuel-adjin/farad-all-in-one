/** Builders for schema.org JSON-LD. Content must mirror what the page visibly shows. */

export type HowToStep = { title: string; body: string };
export type FaqItem = { q: string; a: string };
export type BreadcrumbItem = { name: string; url: string };
type JsonLdObject = Record<string, unknown>;

export function webApplicationSchema(input: { name: string; description: string; url: string }): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: input.name,
    description: input.description,
    url: input.url,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
}

export function faqSchema(items: readonly FaqItem[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function howToSchema(name: string, steps: readonly HowToStep[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name,
    step: steps.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: step.title,
      text: step.body,
    })),
  };
}

export function breadcrumbSchema(items: readonly BreadcrumbItem[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function websiteSchema(input: { name: string; description: string; url: string }): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: input.name,
    description: input.description,
    url: input.url,
    publisher: { "@type": "Organization", name: input.name, url: input.url },
  };
}

export function articleSchema(input: {
  headline: string;
  description: string;
  url: string;
  dateModified: string;
  publisherName: string;
  publisherUrl: string;
}): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.headline,
    description: input.description,
    url: input.url,
    mainEntityOfPage: input.url,
    dateModified: input.dateModified,
    author: { "@type": "Organization", name: input.publisherName, url: input.publisherUrl },
    publisher: { "@type": "Organization", name: input.publisherName, url: input.publisherUrl },
  };
}

/** Serializes JSON-LD safely for inline <script>: escaping "<" prevents breaking out of the tag. */
export function serializeJsonLd(data: JsonLdObject | readonly JsonLdObject[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
