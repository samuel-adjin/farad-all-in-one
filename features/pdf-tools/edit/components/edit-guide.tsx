import { ChevronDown } from "lucide-react";
import { ToolChip } from "@/components/shared/tool-chip";
import type { ToolGuideContent } from "@/components/shared/tool-structured-data";
import { PLANS } from "@/config/plans";
import { getTool } from "@/config/tools";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";

const STEPS = [
  { title: "Add your PDF", body: "Choose a PDF, or drop it on the page. Nothing is uploaded." },
  {
    title: "Change text and images",
    body: "Select a line to retype it, or select an image to replace or remove it. You can also add new text and images.",
  },
  { title: "Download", body: "Your edited PDF is saved as a new file on your device. The original stays as it was." },
];

const UPLOAD_QUESTION = {
  q: "Are my files uploaded?",
  a: "No. Editing runs in your browser using your device’s memory. Your file and images stay on your computer or phone, and closing the tab clears them.",
};

const SIZE_QUESTION = {
  q: "Is there a size limit?",
  a: `Editing takes PDFs up to ${formatBytes(PLANS.free.maxFileBytes)} and PNG or JPG images up to 10 MB.`,
};

const PASSWORD_QUESTION = {
  q: "Can I edit password-protected PDFs?",
  a: "Not yet. Remove the password with the app that created the file, then add it again. We never try to break a password.",
};

const FAQ = [
  UPLOAD_QUESTION,
  {
    q: "Is the old text removed from the file?",
    a: "No. Your changes are drawn on top of the page: the old text or image is covered, but it is still in the file and can be found by copying, searching or with other PDF tools. Don’t use editing to hide sensitive information; use Redact PDF, which removes content for good.",
  },
  {
    q: "Why does my new text look slightly different?",
    a: "Most PDFs only include the letters they already use, so new text is set in the closest standard font (Helvetica, Times or Courier) at the original size. Characters outside Western European languages aren’t supported yet.",
  },
  {
    q: "Can I edit scanned documents?",
    a: "Scans are pictures of text, so there are no lines to retype. You can still type new text anywhere and add images. Text on rotated pages can’t be edited yet.",
  },
  SIZE_QUESTION,
  PASSWORD_QUESTION,
];

const RELATED = ["add-text", "merge", "split", "compress", "rotate"];

const ADD_TEXT_STEPS = [
  { title: "Add your PDF", body: "Choose a PDF, or drop it on the page. Nothing is uploaded." },
  {
    title: "Click and type",
    body: "Click anywhere on a page and start typing. Pick the font, size and colour, then drag the text into place.",
  },
  { title: "Download", body: "Your PDF with the new text is saved as a new file on your device. The original stays as it was." },
];

const ADD_TEXT_FAQ = [
  UPLOAD_QUESTION,
  {
    q: "Which fonts can I use?",
    a: "Sans serif (Helvetica), serif (Times) and monospace (Courier), each in regular, bold and italic. These standard PDF fonts open the same way in every PDF reader. Characters outside Western European languages aren’t supported yet.",
  },
  {
    q: "Can I fill in a form or write on a scanned page?",
    a: "Yes. Click on the form line or anywhere on the scan and type. The text is drawn onto the page, so it works even when the PDF has no form fields. Text can’t be added to rotated pages yet.",
  },
  {
    q: "Can I change the text after adding it?",
    a: "Yes, until you download. Select the text to change its style, move it, edit it or remove it, and use Undo if you change your mind. In the downloaded file it becomes part of the page.",
  },
  SIZE_QUESTION,
  PASSWORD_QUESTION,
];

const ADD_TEXT_RELATED = ["edit", "merge", "split", "rotate"];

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

export const EditHowTo = () => <HowTo id="edit-howto" title="How to edit a PDF" steps={STEPS} />;
export const EditFaq = () => <Faq id="edit-faq" items={FAQ} />;
export const EditRelatedTools = () => <RelatedTools id="edit-related" tools={RELATED} />;

export const AddTextHowTo = () => <HowTo id="add-text-howto" title="How to add text to a PDF" steps={ADD_TEXT_STEPS} />;
export const AddTextFaq = () => <Faq id="add-text-faq" items={ADD_TEXT_FAQ} />;
export const AddTextRelatedTools = () => <RelatedTools id="add-text-related" tools={ADD_TEXT_RELATED} />;

export const EDIT_GUIDE: ToolGuideContent = {
  howToTitle: "How to edit a PDF",
  steps: STEPS,
  faq: FAQ,
};

export const ADD_TEXT_GUIDE: ToolGuideContent = {
  howToTitle: "How to add text to a PDF",
  steps: ADD_TEXT_STEPS,
  faq: ADD_TEXT_FAQ,
};
