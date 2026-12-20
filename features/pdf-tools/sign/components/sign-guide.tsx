import { ChevronDown } from "lucide-react";
import { ToolChip } from "@/components/shared/tool-chip";
import { PLANS } from "@/config/plans";
import { getTool } from "@/config/tools";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";

const STEPS = [
  { title: "Add your PDF", body: "Choose a PDF, or drop it on the page. Nothing is uploaded." },
  {
    title: "Create and place your signature",
    body: "Type your name, draw your signature or upload a picture of it. Place it on any page, then drag it into position and add the date.",
  },
  { title: "Download", body: "Your signed PDF is saved as a new file on your device. The original stays as it was." },
];

const FAQ = [
  {
    q: "Do I need an account to sign?",
    a: "No. Signing yourself is free and needs no account or email address. Open your PDF, add your signature and download the signed copy.",
  },
  {
    q: "Are my files or my signature uploaded?",
    a: "No. Everything runs in your browser using your device’s memory. Your PDF and your signature stay on your computer or phone, and closing the tab clears them. We don’t save your signature for next time.",
  },
  {
    q: "Is this a legally binding signature?",
    a: "This adds a picture of your signature to the page, like signing a printout. Many everyday documents accept that, but it isn’t a certificate-based digital signature and doesn’t prove who signed. Check what the person asking for your signature needs.",
  },
  {
    q: "Can I sign without a mouse or touch screen?",
    a: "Yes. Type your name to make a signature, then place it with the keyboard: arrow keys move it (hold Shift for bigger steps), plus and minus resize it, and Delete removes it. The list beside the page has the same buttons.",
  },
  {
    q: "Can I sign on more than one page?",
    a: "Yes. Make your signature once, then place it on as many pages as you like. Use the page list below the document to move between pages.",
  },
  {
    q: "Can someone else sign the PDF too?",
    a: "With Premium you can send a document for others to sign and track who has signed. They don’t need an account.",
  },
  {
    q: "Is there a size limit?",
    a: `Free signing takes PDFs up to ${formatBytes(PLANS.free.maxFileBytes)}. Premium raises the limit to ${formatBytes(PLANS.premium.maxFileBytes)}. Password-protected PDFs need their password removed first.`,
  },
];

const RELATED = ["request-signatures", "fill-sign", "edit", "merge", "protect"];
type Step = { title: string; body: string };

export function HowTo({ id, title, steps }: { id: string; title: string; steps: readonly Step[] }) {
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

export function Faq({ id, items }: { id: string; items: readonly Question[] }) {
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

export function RelatedTools({ id, tools }: { id: string; tools: readonly string[] }) {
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

export const SignHowTo = () => <HowTo id="sign-howto" title="How to sign a PDF" steps={STEPS} />;
export const SignFaq = () => <Faq id="sign-faq" items={FAQ} />;
export const SignRelatedTools = () => <RelatedTools id="sign-related" tools={RELATED} />;
