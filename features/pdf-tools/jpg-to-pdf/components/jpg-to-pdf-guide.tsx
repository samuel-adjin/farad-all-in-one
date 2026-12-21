import { ChevronDown } from "lucide-react";
import { ToolChip } from "@/components/shared/tool-chip";
import type { ToolGuideContent } from "@/components/shared/tool-structured-data";
import { PLANS } from "@/config/plans";
import { getTool } from "@/config/tools";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";
import { MAX_IMAGES } from "../utils/limits";

const STEPS = [
  { title: "Add your images", body: "Choose JPG or PNG photos and scans, or drop them on the page. Nothing is uploaded." },
  { title: "Set the order", body: "Move images up or down. Each image becomes one page, fitted to its photo, A4 or Letter." },
  { title: "Download", body: "Your PDF is built on your device in seconds, ready to download." },
];

const FAQ = [
  {
    q: "Are my images uploaded?",
    a: "No. The PDF is built in your browser using your device’s memory. Your images stay on your computer or phone, and closing the tab clears them.",
  },
  {
    q: "Does converting reduce photo quality?",
    a: "No. JPG photos are placed in the PDF exactly as they are, without re-compressing. PNG images are kept lossless.",
  },
  {
    q: "Why are my phone photos the right way up?",
    a: "Phones save photos sideways and record which way to turn them. We read that setting so every page comes out upright.",
  },
  {
    q: "How many images can I add?",
    a: `Up to ${MAX_IMAGES} images, each up to ${formatBytes(PLANS.free.maxFileBytes)}.`,
  },
  {
    q: "Which formats are supported?",
    a: "JPG and PNG. For HEIC photos from an iPhone, export them as JPG first, or set the camera to “Most Compatible”.",
  },
];

const RELATED = ["pdf-to-jpg", "merge", "compress", "reorder"];

export function JpgToPdfHowTo() {
  return (
    <section aria-labelledby="jpg-to-pdf-howto">
      <h2 id="jpg-to-pdf-howto" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
        How to convert JPG to PDF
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

export function JpgToPdfFaq() {
  return (
    <section aria-labelledby="jpg-to-pdf-faq">
      <h2 id="jpg-to-pdf-faq" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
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

export function JpgToPdfRelatedTools() {
  return (
    <section aria-labelledby="jpg-to-pdf-related">
      <h2 id="jpg-to-pdf-related" className="m-0 mb-3 text-h3 font-semibold">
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

export const JPG_TO_PDF_GUIDE: ToolGuideContent = {
  howToTitle: "How to convert JPG to PDF",
  steps: STEPS,
  faq: FAQ,
};
