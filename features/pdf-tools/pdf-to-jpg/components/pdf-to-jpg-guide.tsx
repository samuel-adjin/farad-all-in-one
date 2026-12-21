import { ChevronDown } from "lucide-react";
import { ToolChip } from "@/components/shared/tool-chip";
import type { ToolGuideContent } from "@/components/shared/tool-structured-data";
import { PLANS } from "@/config/plans";
import { getTool } from "@/config/tools";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";

const STEPS = [
  { title: "Add your PDF", body: "Choose a PDF, or drop it on the page. Nothing is uploaded." },
  { title: "Pick a quality", body: "Standard (150 DPI) suits screens and email. High (300 DPI) is sharp enough to print." },
  { title: "Download", body: "Every page becomes its own JPG, drawn on your device and ready to download." },
];

const FAQ = [
  {
    q: "Are my files uploaded?",
    a: "No. Pages are drawn as images in your browser using your device’s memory. Your file stays on your computer or phone, and closing the tab clears it.",
  },
  {
    q: "What resolution are the images?",
    a: "Standard renders at 150 DPI and High at 300 DPI. Very large pages are drawn at a slightly lower resolution so your browser can handle them.",
  },
  {
    q: "Is there a size limit?",
    a: `Conversion takes PDFs up to ${formatBytes(PLANS.free.maxFileBytes)}.`,
  },
  {
    q: "Is the original file changed?",
    a: "No. Your PDF is only read; the images are new files.",
  },
  {
    q: "Can I convert password-protected PDFs?",
    a: "Not yet. Remove the password first with Unlock PDF, then add the file again. We never try to break a password.",
  },
];

const RELATED = ["jpg-to-pdf", "compress", "split", "unlock"];

export function PdfToJpgHowTo() {
  return (
    <section aria-labelledby="pdf-to-jpg-howto">
      <h2 id="pdf-to-jpg-howto" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
        How to convert PDF to JPG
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

export function PdfToJpgFaq() {
  return (
    <section aria-labelledby="pdf-to-jpg-faq">
      <h2 id="pdf-to-jpg-faq" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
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

export function PdfToJpgRelatedTools() {
  return (
    <section aria-labelledby="pdf-to-jpg-related">
      <h2 id="pdf-to-jpg-related" className="m-0 mb-3 text-h3 font-semibold">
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

export const PDF_TO_JPG_GUIDE: ToolGuideContent = {
  howToTitle: "How to convert PDF to JPG",
  steps: STEPS,
  faq: FAQ,
};
