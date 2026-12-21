import { ChevronDown } from "lucide-react";
import { ToolChip } from "@/components/shared/tool-chip";
import type { ToolGuideContent } from "@/components/shared/tool-structured-data";
import { PLANS } from "@/config/plans";
import { getTool } from "@/config/tools";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";

const STEPS = [
  { title: "Add your files", body: "Choose two or more PDFs, or drop them on the page. Nothing is uploaded." },
  {
    title: "Pick pages and order",
    body: "Drag files into place, or switch to Pages to preview every page, leave some out, and move any page anywhere.",
  },
  { title: "Merge and download", body: "Your merged PDF is built on your device in seconds." },
];

export const MERGE_FAQ = [
  {
    q: "Are my files uploaded?",
    a: "No. Merging runs in your browser using your device’s memory. Your files stay on your computer or phone, and closing the tab clears them.",
  },
  {
    q: "Is there a limit on files or size?",
    a: `Merges take PDFs up to ${formatBytes(PLANS.free.maxFileBytes)} each.`,
  },
  {
    q: "Will links, bookmarks and form fields survive?",
    a: "Page content and in-page links are kept. Bookmarks (the document outline) and interactive form fields may not carry over to the merged file.",
  },
  {
    q: "Can I merge password-protected PDFs?",
    a: "Not yet. Remove the password with the app that created the file, then add it again. We never try to break a password.",
  },
];

const RELATED = ["split", "compress", "reorder", "jpg-to-pdf"];

export function MergeHowTo() {
  return (
    <section aria-labelledby="merge-howto">
      <h2 id="merge-howto" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
        How to merge PDFs
      </h2>
      <ol className="mt-6 grid list-none gap-6 p-0 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title} className="grid gap-2">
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

export function MergeFaq() {
  return (
    <section aria-labelledby="merge-faq">
      <h2 id="merge-faq" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
        Questions
      </h2>
      <div className="mt-4 border-t border-border">
        {MERGE_FAQ.map((item, index) => (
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

export function RelatedTools() {
  return (
    <section aria-labelledby="merge-related">
      <h2 id="merge-related" className="m-0 mb-3 text-h3 font-semibold">
        Related tools
      </h2>
      <div className="flex flex-wrap gap-2">
        {RELATED.map((id) => {
          const tool = getTool(id);
          return tool ? <ToolChip key={id} icon={tool.icon} label={tool.name} href={tool.href} /> : null;
        })}
      </div>
    </section>
  );
}

export const MERGE_GUIDE: ToolGuideContent = {
  howToTitle: "How to merge PDFs",
  steps: STEPS,
  faq: MERGE_FAQ,
};
