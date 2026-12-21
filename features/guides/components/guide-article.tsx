import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GuideRelatedTools } from "@/components/shared/tool-guide";
import { ROUTES } from "@/config/routes";
import { getTool } from "@/config/tools";
import type { GuideArticle as GuideArticleData } from "../articles";

const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

/** A how-to article with a call to action for its tool. */
export function GuideArticle({ guide }: { guide: GuideArticleData }) {
  const tool = getTool(guide.toolId);
  return (
    <main className="wrap pb-22">
      <article className="mx-auto max-w-[720px] pt-5 md:pt-10">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-body-sm text-muted-foreground">
          <Link href={ROUTES.guides} className="text-muted-foreground no-underline hover:text-foreground">
            Guides
          </Link>
        </nav>
        <h1 className="mt-3 mb-0 text-[30px] leading-9 font-semibold tracking-[-0.03em] md:text-h1">{guide.title}</h1>
        <p className="mt-2 mb-0 text-body-sm text-muted-foreground">
          Updated <time dateTime={guide.updated}>{formatDate(guide.updated)}</time> · {guide.readingMinutes} min read
        </p>
        <p className="mt-5 mb-0 text-base leading-7 text-muted-foreground md:text-body-lg">{guide.intro}</p>

        {tool?.href ? <ToolCallout href={tool.href} name={tool.name} description={tool.description} /> : null}

        {guide.sections.map((section) => (
          <section key={section.heading} className="mt-10">
            <h2 className="m-0 text-[22px] leading-[28px] font-semibold tracking-[-0.02em] md:text-h3">{section.heading}</h2>
            {section.paragraphs?.map((paragraph) => (
              <p key={paragraph} className="mt-3 mb-0 text-base leading-7">
                {paragraph}
              </p>
            ))}
            {section.steps ? (
              <ol className="mt-3 mb-0 grid gap-2 pl-6 text-base leading-7">
                {section.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            ) : null}
            {section.bullets ? (
              <ul className="mt-3 mb-0 grid gap-2 pl-6 text-base leading-7">
                {section.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}

        {tool?.href ? <ToolCallout href={tool.href} name={tool.name} description={tool.description} /> : null}

        <div className="mt-12">
          <GuideRelatedTools id="guide-related" toolIds={guide.relatedToolIds} />
        </div>
      </article>
    </main>
  );
}

function ToolCallout({ href, name, description }: { href: string; name: string; description: string }) {
  return (
    <aside className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-accent p-4 text-accent-foreground">
      <div>
        <p className="m-0 text-label font-semibold">{name}</p>
        <p className="m-0 text-body-sm">{description}. Free, in your browser.</p>
      </div>
      <Button asChild>
        <Link href={href}>
          Open {name}
          <ArrowRight aria-hidden="true" strokeWidth={1.75} />
        </Link>
      </Button>
    </aside>
  );
}
