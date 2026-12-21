import { ChevronDown } from "lucide-react";
import { ToolChip } from "@/components/shared/tool-chip";
import type { ToolGuideContent } from "@/components/shared/tool-structured-data";
import { PLANS } from "@/config/plans";
import { getTool } from "@/config/tools";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";

const STEPS = [
  { title: "Add your PDF", body: "Choose a PDF, or drop it on the page. Nothing is uploaded." },
  {
    title: "Highlight, comment, draw",
    body: "Drag over text to highlight it, click to leave a comment, or draw freehand. Undo anything you change your mind about.",
  },
  { title: "Download", body: "Your annotated PDF is saved as a new file on your device. The original stays as it was." },
];

const FAQ = [
  {
    q: "Are my files uploaded?",
    a: "No. Annotating runs in your browser using your device’s memory. Your file stays on your computer or phone, and closing the tab clears it.",
  },
  {
    q: "Will my comments open in other PDF readers?",
    a: "Yes. Highlights, comments and drawings are saved as standard PDF annotations, so they show in Adobe Acrobat, Apple Preview, Chrome, Edge and most other readers. Comments open as pop-up notes, and others can reply to, change or delete them.",
  },
  {
    q: "Does highlighting hide or remove text?",
    a: "No. Annotations sit on top of the page and the text underneath stays in the file. Anyone can remove an annotation in another reader. Don’t use highlighting or drawing to hide sensitive information.",
  },
  {
    q: "Can I highlight scanned documents?",
    a: "Yes. Scans are pictures of text, so there are no words to snap to. Drag a box over the part you want and that area is highlighted.",
  },
  {
    q: "Can I annotate without a mouse?",
    a: "Highlights and comments can be added with the keyboard: pick a line from the list to highlight it, or press Enter on the page to add a comment and move it with the arrow keys. Drawing needs a mouse, pen or touch screen.",
  },
  {
    q: "What happens to annotations already in my PDF?",
    a: "They are kept as they are in the downloaded file. They aren’t shown or editable here yet.",
  },
  {
    q: "Is there a size limit?",
    a: `Annotating takes PDFs up to ${formatBytes(PLANS.free.maxFileBytes)}. Password-protected PDFs need their password removed first.`,
  },
];

const RELATED = ["edit", "add-text", "sign", "merge", "compress"];
type Step = { title: string; body: string };

function HowTo({ id, title, steps }: { id: string; title: string; steps: readonly Step[] }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
        {title}
      </h2>
      <ol className="mt-6 grid list-none gap-6 p-0 md:grid-cols-3">
        {steps.map((step, index) => (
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

type Question = { q: string; a: string };

function Faq({ id, items }: { id: string; items: readonly Question[] }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
        Questions
      </h2>
      <div className="mt-4 border-t border-border">
        {items.map((item, index) => (
          <details key={item.q} open={index < 2} className="group border-b border-border py-4">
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

function RelatedTools({ id, tools }: { id: string; tools: readonly string[] }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="m-0 mb-3 text-h3 font-semibold">
        Related tools
      </h2>
      <div className="flex flex-wrap gap-2">
        {tools.map((toolId) => {
          const tool = getTool(toolId);
          return tool ? <ToolChip key={toolId} icon={tool.icon} label={tool.name} href={tool.href} /> : null;
        })}
      </div>
    </section>
  );
}

export const AnnotateHowTo = () => <HowTo id="annotate-howto" title="How to annotate a PDF" steps={STEPS} />;
export const AnnotateFaq = () => <Faq id="annotate-faq" items={FAQ} />;
export const AnnotateRelatedTools = () => <RelatedTools id="annotate-related" tools={RELATED} />;

export const ANNOTATE_GUIDE: ToolGuideContent = {
  howToTitle: "How to annotate a PDF",
  steps: STEPS,
  faq: FAQ,
};
