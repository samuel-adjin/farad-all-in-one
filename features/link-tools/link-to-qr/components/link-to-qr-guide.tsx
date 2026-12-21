import { ChevronDown } from "lucide-react";
import { ToolChip } from "@/components/shared/tool-chip";
import type { ToolGuideContent } from "@/components/shared/tool-structured-data";
import { getTool } from "@/config/tools";

const STEPS = [
  { title: "Paste your link", body: "Any web address works. We add https:// if you leave it off." },
  { title: "Pick size and strength", body: "Go large for print. Stronger error correction keeps the code scannable if it gets scuffed." },
  { title: "Download", body: "Save it as a PNG for documents and slides, or an SVG that stays sharp at any size." },
];

const FAQ = [
  {
    q: "Is my link sent anywhere?",
    a: "No. The QR code is drawn in your browser. Your link isn’t uploaded, stored or tracked.",
  },
  {
    q: "Do the QR codes expire?",
    a: "No. The link is stored inside the code itself, so it works for as long as the web address does.",
  },
  {
    q: "Should I download PNG or SVG?",
    a: "PNG works almost everywhere. SVG is best for print and design tools because it stays sharp at any size.",
  },
  {
    q: "Why won’t a long link scan?",
    a: "Longer links make denser codes that are harder to scan when printed small. Print it larger or use a shorter link.",
  },
];

const RELATED = ["sign", "watermark", "jpg-to-pdf", "merge"];

export function LinkToQrHowTo() {
  return (
    <section aria-labelledby="link-to-qr-howto">
      <h2 id="link-to-qr-howto" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
        How to turn a link into a QR code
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

export function LinkToQrFaq() {
  return (
    <section aria-labelledby="link-to-qr-faq">
      <h2 id="link-to-qr-faq" className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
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

export function LinkToQrRelatedTools() {
  return (
    <section aria-labelledby="link-to-qr-related">
      <h2 id="link-to-qr-related" className="m-0 mb-3 text-h3 font-semibold">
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

export const LINK_TO_QR_GUIDE: ToolGuideContent = {
  howToTitle: "How to turn a link into a QR code",
  steps: STEPS,
  faq: FAQ,
};
