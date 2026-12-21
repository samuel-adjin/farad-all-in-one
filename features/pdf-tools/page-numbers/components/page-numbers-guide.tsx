import { ChevronDown } from "lucide-react";
import { ToolChip } from "@/components/shared/tool-chip";
import type { ToolGuideContent } from "@/components/shared/tool-structured-data";
import { PLANS } from "@/config/plans";
import { getTool } from "@/config/tools";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";

const STEPS = [
  { title: "Add your PDF", body: "Choose a PDF, or drop it on the page. Nothing is uploaded." },
  {
    title: "Pick a style",
    body: "Use simple numbers like “Page 1 of 9”, or Bates numbers with your own prefix. Choose where they go and which pages get one.",
  },
  { title: "Download", body: "Your numbered PDF is saved on your device in seconds, ready to download." },
];

const FAQ = [
  {
    q: "Are my files uploaded?",
    a: "No. Numbering runs in your browser using your device’s memory. Your file stays on your computer or phone, and closing the tab clears it.",
  },
  {
    q: "What is Bates numbering?",
    a: "A Bates number is a fixed-width identifier, such as ACME000123, stamped on every page so each page of a document set can be referred to exactly. Set a prefix, a starting number and how many digits to pad to.",
  },
  {
    q: "Is this a full legal production tool?",
    a: "No. We stamp visible Bates labels on your pages. We don’t keep a production log or index across files; continue numbering in the next file by setting its starting number.",
  },
  {
    q: "Can I skip the cover page?",
    a: "Yes. Set “From page” to 2. Numbering starts at your chosen start number on that page.",
  },
  {
    q: "Is the original file changed?",
    a: "No. Your original PDF is never modified; the numbered pages are saved as a new file.",
  },
  {
    q: "Is there a size limit?",
    a: `Numbering takes PDFs up to ${formatBytes(PLANS.free.maxFileBytes)}.`,
  },
];

const RELATED = ["add-text", "edit", "merge", "split"];

export function PageNumbersHowTo() {
  return (
    <section aria-labelledby="page-numbers-howto">
      <h2 id="page-numbers-howto" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
        How to add page numbers to a PDF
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

export function PageNumbersFaq() {
  return (
    <section aria-labelledby="page-numbers-faq">
      <h2 id="page-numbers-faq" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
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

export function PageNumbersRelatedTools() {
  return (
    <section aria-labelledby="page-numbers-related">
      <h2 id="page-numbers-related" className="m-0 mb-3 text-h3 font-semibold">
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

export const PAGE_NUMBERS_GUIDE: ToolGuideContent = {
  howToTitle: "How to add page numbers to a PDF",
  steps: STEPS,
  faq: FAQ,
};
