import { Lock, ShieldCheck, Trash2, type LucideIcon } from "lucide-react";

const POINTS: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: Lock,
    title: "Processed in your browser",
    body: "Every tool runs on your device. Your file never touches our servers.",
  },
  {
    icon: Trash2,
    title: "Nothing stored",
    body: "Your file is held only in your browser tab while you work. Close the tab and it’s gone. We never keep a copy.",
  },
  {
    icon: ShieldCheck,
    title: "Never read, sold or used for training",
    body: "We don’t look inside your documents.",
  },
];

export function PrivacySection() {
  return (
    <section className="border-t border-border py-14 md:py-22">
      <div className="wrap">
        <h2 className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">Your files stay yours</h2>
        <p className="mt-3.5 mb-0 max-w-[520px] text-base leading-6 text-muted-foreground md:mt-5 md:text-body-lg">
          You shouldn’t have to trust a website with a lease, a payslip or a passport scan. So we built Inkwell to need as
          little trust as possible.
        </p>
        <ul className="mt-8 grid list-none gap-7 p-0 md:grid-cols-3 md:gap-8">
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
    </section>
  );
}
