import { describe, expect, it } from "vitest";
import { breadcrumbSchema, faqSchema, howToSchema, serializeJsonLd, webApplicationSchema } from "./schema";

describe("schema builders", () => {
  it("builds an FAQPage with one Question per item", () => {
    const schema = faqSchema([{ q: "Is it free?", a: "Yes." }]);
    expect(schema["@type"]).toBe("FAQPage");
    expect(schema.mainEntity).toEqual([
      { "@type": "Question", name: "Is it free?", acceptedAnswer: { "@type": "Answer", text: "Yes." } },
    ]);
  });

  it("numbers HowTo steps and breadcrumbs from 1", () => {
    const howTo = howToSchema("How to merge", [{ title: "Add", body: "Add files" }, { title: "Merge", body: "Merge them" }]);
    expect(howTo.step).toMatchObject([{ position: 1, name: "Add" }, { position: 2, name: "Merge" }]);
    const crumbs = breadcrumbSchema([{ name: "Home", url: "https://x.test/" }]);
    expect(crumbs.itemListElement).toEqual([{ "@type": "ListItem", position: 1, name: "Home", item: "https://x.test/" }]);
  });

  it("marks tools as free web applications", () => {
    const app = webApplicationSchema({ name: "Merge PDF", description: "d", url: "https://x.test/merge-pdf" });
    expect(app).toMatchObject({ "@type": "WebApplication", isAccessibleForFree: true, offers: { price: "0" } });
  });

  it("escapes < so content cannot close the script tag", () => {
    const out = serializeJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(JSON.parse(out)).toEqual({ name: "</script><script>alert(1)</script>" });
  });
});
