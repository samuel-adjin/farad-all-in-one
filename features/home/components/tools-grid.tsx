import Link from "next/link";
import { Lock } from "lucide-react";
import { TOOLS, TOOL_CATEGORIES, type Tool } from "@/config/tools";

function PremiumTag() {
  return <span className="rounded-[4px] bg-accent px-1.5 text-[11px] leading-4 font-medium text-accent-foreground">Premium</span>;
}

function ToolItem({ tool }: { tool: Tool }) {
  const Icon = tool.icon;
  const body = (
    <>
      <span className="grid size-8 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
        <Icon className="size-4" aria-hidden="true" strokeWidth={1.75} />
      </span>
      <span>
        <span className="flex flex-wrap items-center gap-1.5 text-label font-medium">
          {tool.name}
          {tool.local ? (
            <Lock className="size-3 text-success" aria-label="Runs in your browser" strokeWidth={1.75} />
          ) : null}
          {tool.premium ? <PremiumTag /> : null}
          {tool.href ? null : <span className="sr-only">(coming soon)</span>}
        </span>
        <span className="block text-body-sm leading-[18px] text-muted-foreground">{tool.description}</span>
      </span>
    </>
  );
  const className = "-mx-2 flex gap-3 rounded-md px-2 py-2.5 text-foreground no-underline";

  return tool.href ? (
    <Link href={tool.href} className={`${className} hover:bg-card hover:shadow-sm`}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

export function ToolsGrid() {
  return (
    <section id="tools" className="scroll-mt-4 border-t border-border py-14 md:py-22">
      <div className="wrap">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">All tools</h2>
            <p className="mt-2 mb-0 text-muted-foreground">Free, no account. Pick one and you’re done in under a minute.</p>
          </div>
          <div className="flex flex-wrap gap-4 text-body-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="size-4 text-success" aria-hidden="true" strokeWidth={1.75} />
              Runs in your browser
            </span>
            <span className="inline-flex items-center gap-1.5">
              <PremiumTag />
              Needs an account
            </span>
          </div>
        </div>
        <div className="grid gap-7 md:grid-cols-3 md:gap-6 lg:grid-cols-5">
          {TOOL_CATEGORIES.map((category) => (
            <div key={category}>
              <h3 className="m-0 mb-3 border-b border-border pb-3 text-body-sm leading-4 font-semibold tracking-[0.06em] text-muted-foreground uppercase">
                {category}
              </h3>
              <ul className="m-0 list-none p-0">
                {TOOLS.filter((tool) => tool.category === category).map((tool) => (
                  <li key={tool.id}>
                    <ToolItem tool={tool} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
