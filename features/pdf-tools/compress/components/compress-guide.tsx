import { ChevronDown } from "lucide-react";
import { ToolChip } from "@/components/shared/tool-chip";
import type { ToolGuideContent } from "@/components/shared/tool-structured-data";
import { PLANS } from "@/config/plans";
import { getTool } from "@/config/tools";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";

const STEPS = [
  { title: "Add your PDF", body: "Choose a PDF, or drop it on the page. Nothing is uploaded." },
  {
    title: "Pick a level",
    body: "Basic keeps text selectable. Strong and Extreme save pages as images for much smaller files.",
  },
  { title: "Download", body: "The smaller PDF is built on your device. If it can’t be made smaller, you keep the original." },
];

const FAQ = [
  {
    q: "Are my files uploaded?",
    a: "No. Compression runs in your browser using your device’s memory. Your file stays on your computer or phone, and closing the tab clears it.",
  },
  {
    q: "Which level should I choose?",
    a: "Basic is lossless and keeps text, links and form fields, but often saves little. Strong is best for email and upload forms. Extreme gives the smallest file with visibly softer images.",
  },
  {
    q: "Why can’t I select text after Strong or Extreme?",
    a: "Those levels redraw each page as a compressed image, which is what makes scans and photo-heavy PDFs much smaller. Use Basic when you need searchable text, links or fillable forms.",
  },
  {
    q: "Why didn’t my file get smaller?",
    a: "Some PDFs are already well compressed, or are mostly text that images can’t beat. When that happens we give you back the original rather than a bigger file.",
  },
  {
    q: "Is there a size limit?",
    a: `Compression takes PDFs up to ${formatBytes(PLANS.free.maxFileBytes)}.`,
  },
  {
    q: "Can I compress password-protected PDFs?",
    a: "Not yet. Remove the password with the app that created the file, then add it again. We never try to break a password.",
  },
];

const RELATED = ["merge", "split", "pdf-to-jpg", "remove-metadata"];

export function CompressHowTo() {
  return (
    <section aria-labelledby="compress-howto">
      <h2 id="compress-howto" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
        How to compress a PDF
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

export function CompressFaq() {
  return (
    <section aria-labelledby="compress-faq">
      <h2 id="compress-faq" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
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

export function CompressRelatedTools() {
  return (
    <section aria-labelledby="compress-related">
      <h2 id="compress-related" className="m-0 mb-3 text-h3 font-semibold">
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

export const COMPRESS_GUIDE: ToolGuideContent = {
  howToTitle: "How to compress a PDF",
  steps: STEPS,
  faq: FAQ,
};
