import { ChevronDown } from "lucide-react";
import { ToolChip } from "@/components/shared/tool-chip";
import type { ToolGuideContent } from "@/components/shared/tool-structured-data";
import { PLANS } from "@/config/plans";
import { getTool } from "@/config/tools";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";

const STEPS = [
  { title: "Add your PDF", body: "Choose a password-protected PDF, or drop it on the page. Nothing is uploaded." },
  { title: "Enter the password", body: "Type the password used to open the file, or its owner password." },
  { title: "Download", body: "Your unlocked copy is saved on your device. It opens without a password." },
];

const FAQ = [
  {
    q: "Are my files or passwords uploaded?",
    a: "No. Decryption runs in your browser. Your PDF and password stay on your device, and closing the tab clears them.",
  },
  {
    q: "Can you unlock a PDF if I forgot the password?",
    a: "No. This tool removes a password you already know. We don’t guess or crack passwords.",
  },
  {
    q: "Can I remove printing or copying restrictions?",
    a: "Yes. If the PDF opens without a password but blocks printing, copying or editing, unlocking removes those limits. Only do this for files you own or have permission to change.",
  },
  {
    q: "Which files are supported?",
    a: "PDFs protected with a standard password, using RC4 or AES encryption up to 256-bit. Certificate-based security isn’t supported.",
  },
  {
    q: "Is the original file changed?",
    a: "No. Your original PDF is never modified; the unlocked copy is saved as a new file. Any digital signatures in it will no longer validate.",
  },
  {
    q: "Is there a size limit?",
    a: `Unlocking takes PDFs up to ${formatBytes(PLANS.free.maxFileBytes)}.`,
  },
];

const RELATED = ["protect", "edit", "merge", "compress"];

export function UnlockHowTo() {
  return (
    <section aria-labelledby="unlock-howto">
      <h2 id="unlock-howto" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
        How to remove a password from a PDF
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

export function UnlockFaq() {
  return (
    <section aria-labelledby="unlock-faq">
      <h2 id="unlock-faq" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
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

export function UnlockRelatedTools() {
  return (
    <section aria-labelledby="unlock-related">
      <h2 id="unlock-related" className="m-0 mb-3 text-h3 font-semibold">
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

export const UNLOCK_GUIDE: ToolGuideContent = {
  howToTitle: "How to remove a password from a PDF",
  steps: STEPS,
  faq: FAQ,
};
