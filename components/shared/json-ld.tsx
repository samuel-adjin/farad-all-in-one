import { serializeJsonLd } from "@/lib/seo/schema";

type JsonLdProps = { data: Record<string, unknown> | readonly Record<string, unknown>[] };

/** Renders structured data. Input is escaped by serializeJsonLd, so the inline script is safe. */
export function JsonLd({ data }: JsonLdProps) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
