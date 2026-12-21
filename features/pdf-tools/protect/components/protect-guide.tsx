import { ChevronDown } from "lucide-react";
import { ToolChip } from "@/components/shared/tool-chip";
import type { ToolGuideContent } from "@/components/shared/tool-structured-data";
import { PLANS } from "@/config/plans";
import { getTool } from "@/config/tools";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";
import { LIMITS } from "../utils/protect-options";

const STEPS = [
  { title: "Add your PDF", body: "Choose a PDF, or drop it on the page. Nothing is uploaded." },
  {
    title: "Set a password",
    body: "Type it twice. Optionally add an owner password to limit printing, copying or editing.",
  },
  { title: "Download", body: "Your encrypted PDF is saved on your device. It asks for the password whenever it’s opened." },
];

const FAQ = [
  {
    q: "Are my files or passwords uploaded?",
    a: "No. Encryption runs in your browser. Your PDF and passwords stay on your device, and closing the tab clears them.",
  },
  {
    q: "What if I forget the password?",
    a: "We can’t recover it. We never see your password or your file, so keep the password somewhere safe before you share the PDF.",
  },
  {
    q: "How strong is the encryption?",
    a: `Files are encrypted with standard 128-bit RC4, which every PDF reader can open. It’s weaker than AES-256, so use a long, unique password — up to ${LIMITS.maxPassword} characters — for sensitive documents.`,
  },
  {
    q: "What does the owner password do?",
    a: "It lets you block printing, copying or editing for people who only have the open password. Most PDF apps respect these limits, but some ignore them, so treat them as a deterrent, not a lock.",
  },
  {
    q: "Is the original file changed?",
    a: "No. Your original PDF is never modified; the protected copy is saved as a new file.",
  },
  {
    q: "Is there a size limit?",
    a: `Protection takes PDFs up to ${formatBytes(PLANS.free.maxFileBytes)}.`,
  },
];

const RELATED = ["watermark", "redact", "remove-metadata", "merge"];

export function ProtectHowTo() {
  return (
    <section aria-labelledby="protect-howto">
      <h2 id="protect-howto" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
        How to password-protect a PDF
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

export function ProtectFaq() {
  return (
    <section aria-labelledby="protect-faq">
      <h2 id="protect-faq" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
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

export function ProtectRelatedTools() {
  return (
    <section aria-labelledby="protect-related">
      <h2 id="protect-related" className="m-0 mb-3 text-h3 font-semibold">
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

export const PROTECT_GUIDE: ToolGuideContent = {
  howToTitle: "How to password-protect a PDF",
  steps: STEPS,
  faq: FAQ,
};
