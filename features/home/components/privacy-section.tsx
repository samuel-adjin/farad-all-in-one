import { Clock, Download, Lock, ShieldCheck, Trash2, type LucideIcon } from "lucide-react";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";

const POINTS: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: Lock,
    title: "Processed in your browser",
    body: "Merging, splitting, rotating, signing and most edits run on your device. The file never touches our servers.",
  },
  {
    icon: Clock,
    title: "Deleted in 60 minutes",
    body: "Conversions like PDF to Word need a server. Uploads are encrypted and deleted after 60 minutes — you’ll see the countdown, or delete it now.",
  },
  {
    icon: ShieldCheck,
    title: "Never read, sold or used for training",
    body: "We don’t look inside your documents. Premium files are encrypted at rest and only shared when you share them.",
  },
];

/** Static illustration of a server-side conversion result. Not interactive. */
function ExamplePanel() {
  const fakeButton = "inline-flex h-8 items-center gap-2 rounded-sm px-3 text-[13px] font-medium";
  return (
    <figure className="m-0 grid gap-4 rounded-xl border border-border bg-card p-6 shadow-sm">
      <figcaption className="sr-only">Example: a converted file waiting for download</figcaption>
      <div aria-hidden="true" className="contents">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-label font-medium">Ready to download</span>
          <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-muted px-2.5 text-body-sm text-muted-foreground">
            <Clock className="size-4" strokeWidth={1.75} />
            Auto-deletes in <b className="font-mono font-medium text-foreground tabular-nums">58:12</b>
          </span>
        </div>
        <div className="flex items-center gap-3 rounded-md border border-border bg-card p-3 shadow-sm">
          <FileThumb label="DOC" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-label font-medium">Offer-Letter-Priya-Raman.docx</div>
            <div className="font-mono text-caption text-muted-foreground">3 pages · 86 KB</div>
          </div>
          <span className={`${fakeButton} bg-primary text-primary-foreground`}>
            <Download className="size-4" strokeWidth={1.75} />
            Download
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PrivacyNote icon={ShieldCheck} title="Encrypted upload.">
            Only you have the link.
          </PrivacyNote>
          <span className={fakeButton}>
            <Trash2 className="size-4" strokeWidth={1.75} />
            Delete now
          </span>
        </div>
      </div>
    </figure>
  );
}

export function PrivacySection() {
  return (
    <section className="border-t border-border py-14 md:py-22">
      <div className="wrap grid items-center gap-6 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">Your files stay yours</h2>
          <p className="mt-3.5 mb-0 max-w-[520px] text-base leading-6 text-muted-foreground md:mt-5 md:text-body-lg">
            You shouldn’t have to trust a website with a lease, a payslip or a passport scan. So we built Inkwell to need
            as little trust as possible.
          </p>
          <ul className="mt-8 grid list-none gap-7 p-0">
            {POINTS.map(({ icon: Icon, title, body }) => (
              <li key={title} className="grid grid-cols-[40px_1fr] gap-4">
                <span className="grid size-10 place-items-center rounded-md bg-success-subtle text-success">
                  <Icon className="size-5" aria-hidden="true" strokeWidth={1.75} />
                </span>
                <div>
                  <h3 className="m-0 text-base leading-6 font-semibold">{title}</h3>
                  <p className="mt-1 mb-0 text-body text-muted-foreground">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <ExamplePanel />
      </div>
    </section>
  );
}
