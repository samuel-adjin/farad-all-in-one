import { ChevronDown } from "lucide-react";
import { ToolChip } from "@/components/shared/tool-chip";
import type { ToolGuideContent } from "@/components/shared/tool-structured-data";
import { PLANS } from "@/config/plans";
import { getTool } from "@/config/tools";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";

const STEPS = [
  { title: "Add your PDF", body: "Choose a PDF, or drop it on the page. Nothing is uploaded." },
  {
    title: "Choose pages",
    body: "Type ranges like 1-3, 8, split every page apart, or tick the pages you want from the previews.",
  },
  { title: "Download", body: "Each new PDF is built on your device and ready to download in seconds." },
];

const FAQ = [
  {
    q: "Are my files uploaded?",
    a: "No. Splitting runs in your browser using your device’s memory. Your file stays on your computer or phone, and closing the tab clears it.",
  },
  {
    q: "How do I write page ranges?",
    a: "Separate items with commas. “2” is a single page, “4-7” is pages 4 to 7, and “9-” runs from page 9 to the end. Each item becomes its own PDF.",
  },
  {
    q: "Is there a size limit?",
    a: `Splits take PDFs up to ${formatBytes(PLANS.free.maxFileBytes)}.`,
  },
  {
    q: "Is the original file changed?",
    a: "No. Your original PDF is never modified; the extracted pages are saved as new files.",
  },
  {
    q: "Can I split password-protected PDFs?",
    a: "Not yet. Remove the password with the app that created the file, then add it again. We never try to break a password.",
  },
];

const RELATED = ["merge", "compress", "reorder", "rotate"];

export function SplitHowTo() {
  return (
    <section aria-labelledby="split-howto">
      <h2 id="split-howto" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
        How to split a PDF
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

export function SplitFaq() {
  return (
    <section aria-labelledby="split-faq">
      <h2 id="split-faq" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
        Questions
      </h2>
      <div className="mt-4 border-t border-border">
        {FAQ.map((item, index) => (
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

export function SplitRelatedTools() {
  return (
    <section aria-labelledby="split-related">
      <h2 id="split-related" className="m-0 mb-3 text-h3 font-semibold">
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

export const SPLIT_GUIDE: ToolGuideContent = {
  howToTitle: "How to split a PDF",
  steps: STEPS,
  faq: FAQ,
};
