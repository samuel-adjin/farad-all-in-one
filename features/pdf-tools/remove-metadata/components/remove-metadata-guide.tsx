import { ChevronDown } from "lucide-react";
import { ToolChip } from "@/components/shared/tool-chip";
import type { ToolGuideContent } from "@/components/shared/tool-structured-data";
import { PLANS } from "@/config/plans";
import { getTool } from "@/config/tools";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";

const STEPS = [
  { title: "Add your PDF", body: "Choose a PDF, or drop it on the page. Nothing is uploaded." },
  { title: "Review what’s inside", body: "See the author, dates, software and edit history stored in the file." },
  { title: "Download", body: "Get a clean copy with all of it removed. Your pages look exactly the same." },
];

const FAQ = [
  {
    q: "Is my file uploaded?",
    a: "No. The PDF is cleaned in your browser and never leaves your device. Closing the tab clears it.",
  },
  {
    q: "What gets removed?",
    a: "The document properties (title, author, subject, keywords, creating software and dates), any custom properties, XMP metadata, private editing-app data, the document ID, and earlier saved versions left in the file by incremental saves.",
  },
  {
    q: "What isn’t removed?",
    a: "Anything on the page itself: text, images, comments, form field values and attachments stay as they are. To permanently hide text or areas on a page, use Redact PDF.",
  },
  {
    q: "What is edit history in a PDF?",
    a: "Some apps save changes by appending them to the end of the file, so earlier versions, including deleted text, can still be recovered. Cleaning rewrites the file so only the current version remains.",
  },
  {
    q: "Is the original file changed?",
    a: "No. The clean copy is saved as a new file. Any digital signatures in it will no longer validate.",
  },
  {
    q: "Is there a size limit?",
    a: `Cleaning takes PDFs up to ${formatBytes(PLANS.free.maxFileBytes)}.`,
  },
];

const RELATED = ["redact", "protect", "compress", "merge"];

export function RemoveMetadataHowTo() {
  return (
    <section aria-labelledby="metadata-howto">
      <h2 id="metadata-howto" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
        How to remove metadata from a PDF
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

export function RemoveMetadataFaq() {
  return (
    <section aria-labelledby="metadata-faq">
      <h2 id="metadata-faq" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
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

export function RemoveMetadataRelatedTools() {
  return (
    <section aria-labelledby="metadata-related">
      <h2 id="metadata-related" className="m-0 mb-3 text-h3 font-semibold">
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

export const REMOVE_METADATA_GUIDE: ToolGuideContent = {
  howToTitle: "How to remove metadata from a PDF",
  steps: STEPS,
  faq: FAQ,
};
