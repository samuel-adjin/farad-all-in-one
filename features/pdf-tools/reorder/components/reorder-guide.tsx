import { ChevronDown } from "lucide-react";
import { ToolChip } from "@/components/shared/tool-chip";
import type { ToolGuideContent } from "@/components/shared/tool-structured-data";
import { PLANS } from "@/config/plans";
import { getTool } from "@/config/tools";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";

const STEPS = [
  { title: "Add your PDF", body: "Choose a PDF, or drop it on the page. Nothing is uploaded." },
  {
    title: "Drag pages into place",
    body: "Drag thumbnails to a new spot, use the arrow buttons, or focus a handle and use the arrow keys.",
  },
  { title: "Download", body: "Your reordered PDF is saved on your device in seconds, ready to download." },
];

const FAQ = [
  {
    q: "Are my files uploaded?",
    a: "No. Reordering runs in your browser using your device’s memory. Your file stays on your computer or phone, and closing the tab clears it.",
  },
  {
    q: "Does reordering reduce quality?",
    a: "No. Pages are moved as they are. Text, images and scans are kept exactly as they were.",
  },
  {
    q: "Can I reorder without a mouse?",
    a: "Yes. Each page has Move earlier and Move later buttons, and its handle moves with the arrow keys, Home and End.",
  },
  {
    q: "Is there a size limit?",
    a: `Reordering takes PDFs up to ${formatBytes(PLANS.free.maxFileBytes)}.`,
  },
  {
    q: "Is the original file changed?",
    a: "No. Your original PDF is never modified; the new page order is saved as a new file.",
  },
  {
    q: "Can I reorder password-protected PDFs?",
    a: "Not yet. Remove the password with the app that created the file, then add it again. We never try to break a password.",
  },
];

const RELATED = ["merge", "split", "rotate", "compress"];

export function ReorderHowTo() {
  return (
    <section aria-labelledby="reorder-howto">
      <h2 id="reorder-howto" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
        How to reorder PDF pages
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

export function ReorderFaq() {
  return (
    <section aria-labelledby="reorder-faq">
      <h2 id="reorder-faq" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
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

export function ReorderRelatedTools() {
  return (
    <section aria-labelledby="reorder-related">
      <h2 id="reorder-related" className="m-0 mb-3 text-h3 font-semibold">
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

export const REORDER_GUIDE: ToolGuideContent = {
  howToTitle: "How to reorder PDF pages",
  steps: STEPS,
  faq: FAQ,
};
