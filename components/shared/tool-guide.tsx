import { ChevronDown } from "lucide-react";
import { getTool } from "@/config/tools";
import type { FaqItem, HowToStep } from "@/lib/seo/schema";
import { ToolChip } from "./tool-chip";

const h2Class = "m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2";

type GuideHowToProps = { id: string; title: string; steps: readonly HowToStep[] };

/** Numbered how-to steps for a tool page. */
export function GuideHowTo({ id, title, steps }: GuideHowToProps) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className={h2Class}>
        {title}
      </h2>
      <ol className="mt-6 grid list-none gap-6 p-0 md:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title} className="grid content-start gap-2">
            <span className="font-mono text-body-sm font-medium text-primary" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h3 className="m-0 text-base leading-6 font-semibold">{step.title}</h3>
            <p className="m-0 text-body text-muted-foreground">{step.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

type GuideFaqProps = { id: string; items: readonly FaqItem[] };

/** Expandable questions; the first one starts open. */
export function GuideFaq({ id, items }: GuideFaqProps) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className={h2Class}>
        Questions
      </h2>
      <div className="mt-4 border-t border-border">
        {items.map((item, index) => (
          <details key={item.q} open={index === 0} className="group border-b border-border py-4">
            <summary className="flex cursor-pointer list-none justify-between gap-4 text-body font-medium [&::-webkit-details-marker]:hidden">
              {item.q}
              <ChevronDown
                className="size-4 shrink-0 self-center transition-transform group-open:rotate-180"
                aria-hidden="true"
                strokeWidth={1.75}
              />
            </summary>
            <p className="mt-2 mb-0 text-muted-foreground">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

type GuideRelatedToolsProps = { id: string; toolIds: readonly string[] };

export function GuideRelatedTools({ id, toolIds }: GuideRelatedToolsProps) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="m-0 mb-3 text-h3 font-semibold">
        Related tools
      </h2>
      <div className="flex flex-wrap gap-2">
        {toolIds.map((toolId) => {
          const tool = getTool(toolId);
          return tool ? <ToolChip key={toolId} icon={tool.icon} label={tool.name} href={tool.href} /> : null;
        })}
      </div>
    </section>
  );
}
