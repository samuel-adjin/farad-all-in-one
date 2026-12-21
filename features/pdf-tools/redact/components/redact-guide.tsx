import { ChevronDown } from "lucide-react";
import { ToolChip } from "@/components/shared/tool-chip";
import type { ToolGuideContent } from "@/components/shared/tool-structured-data";
import { PLANS } from "@/config/plans";
import { getTool } from "@/config/tools";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";

const STEPS = [
  { title: "Add your PDF", body: "Choose a PDF, or drop it on the page. It’s processed in your browser, never uploaded." },
  { title: "Mark what to hide", body: "Search for a name or number and redact every match, or drag boxes over anything else." },
  { title: "Download", body: "Marked content is removed from the file, not just covered, and the result is checked before you get it." },
];

const FAQ = [
  {
    q: "Is the content really gone, or just covered?",
    a: "It’s gone. Each page with a redaction is redrawn as an image with the black boxes painted in, and the original page is left out of the new file. The text, images and drawings under the boxes no longer exist in it, so they can’t be copied, searched or uncovered. Before you download, we re-read the file to check that no text is left on those pages.",
  },
  {
    q: "What happens to the rest of the page?",
    a: "Pages with redactions become images, so their text can’t be selected or searched any more, and links and form fields on them stop working. Pages without redactions stay exactly as they were. Links on those pages that point to other pages are cut so they can’t carry removed content along.",
  },
  {
    q: "Does search find everything?",
    a: "Search finds text the PDF stores as text, written left to right. It can’t read text inside scanned images or photos, and it may miss rotated text. Draw boxes over anything search doesn’t outline. If something you searched for is still in the file when you save, we stop and tell you which pages to check.",
  },
  {
    q: "Are my files uploaded?",
    a: "No. Redaction runs in your browser. Your PDF stays on your device, and closing the tab clears it.",
  },
  {
    q: "Is anything else removed?",
    a: "Yes. The new file leaves out the document’s title, author and other details, its bookmarks and any attached files, because they can repeat what you’re hiding. Your original PDF is never modified.",
  },
  {
    q: "Is there a size limit?",
    a: `Redaction takes PDFs up to ${formatBytes(PLANS.free.maxFileBytes)}. Redacted pages are stored as images, so the file may get larger.`,
  },
];

const RELATED = ["protect", "remove-metadata", "edit", "compress"];

export function RedactHowTo() {
  return (
    <section aria-labelledby="redact-howto">
      <h2 id="redact-howto" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
        How to redact a PDF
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

export function RedactFaq() {
  return (
    <section aria-labelledby="redact-faq">
      <h2 id="redact-faq" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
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

export function RedactRelatedTools() {
  return (
    <section aria-labelledby="redact-related">
      <h2 id="redact-related" className="m-0 mb-3 text-h3 font-semibold">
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

export const REDACT_GUIDE: ToolGuideContent = {
  howToTitle: "How to redact a PDF",
  steps: STEPS,
  faq: FAQ,
};
