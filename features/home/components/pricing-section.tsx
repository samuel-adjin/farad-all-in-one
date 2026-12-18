import Link from "next/link";
import { Check, CircleCheck, Cloud, History, Info, Send, Users, X, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/config/plans";
import { ROUTES } from "@/config/routes";
import { formatBytes } from "@/lib/format";

type Feature = { icon: LucideIcon; text: string; dim?: boolean };

const FREE_FEATURES: Feature[] = [
  { icon: Check, text: "All PDF tools, conversion and editor" },
  { icon: Check, text: "Sign documents yourself" },
  { icon: Check, text: "No account needed" },
  { icon: Check, text: `Files up to ${formatBytes(PLANS.free.maxFileBytes)}` },
  { icon: Info, text: "Ads on tool pages", dim: true },
];

const PREMIUM_FEATURES: Feature[] = [
  { icon: Cloud, text: `${PLANS.premium.storageLabel} storage with folders` },
  { icon: History, text: "Version history on every file" },
  { icon: Users, text: "Share links with view or edit access" },
  { icon: Send, text: "Signature requests with tracking" },
  { icon: CircleCheck, text: "Audit certificate for every signed document" },
  { icon: X, text: "No ads" },
];

function FeatureList({ items }: { items: Feature[] }) {
  return (
    <ul className="m-0 grid list-none gap-2.5 p-0">
      {items.map(({ icon: Icon, text, dim }) => (
        <li key={text} className={dim ? "flex gap-2.5 text-body text-muted-foreground" : "flex gap-2.5 text-body"}>
          <Icon
            className={dim ? "mt-[3px] size-4 shrink-0" : "mt-[3px] size-4 shrink-0 text-primary"}
            aria-hidden="true"
            strokeWidth={1.75}
          />
          {text}
        </li>
      ))}
    </ul>
  );
}

const tierClass = "grid content-start gap-5 rounded-xl bg-card p-7";
const priceClass = "text-[40px] leading-[44px] font-semibold tracking-[-0.03em]";

export function PricingSection() {
  return (
    <section id="pricing" className="scroll-mt-4 border-t border-border py-14 md:py-22">
      <div className="wrap">
        <div className="mb-10">
          <h2 className="m-0 text-[24px] leading-[30px] font-semibold tracking-[-0.025em] md:text-h2">
            Free for quick jobs. ${PLANS.premium.priceMonthlyUsd} when it’s your workflow.
          </h2>
          <p className="mt-2 mb-0 text-muted-foreground">
            Every tool stays free. Premium adds a home for your documents and signatures you can prove.
          </p>
        </div>
        <div className="grid max-w-[880px] gap-6 md:grid-cols-2">
          <div className={`${tierClass} border border-border`}>
            <div>
              <h3 className="m-0 text-h3 font-semibold">{PLANS.free.name}</h3>
              <p className="mt-1 mb-0 text-body-sm text-muted-foreground">For one-off tasks</p>
            </div>
            <p className={`m-0 ${priceClass}`}>${PLANS.free.priceMonthlyUsd}</p>
            <FeatureList items={FREE_FEATURES} />
            <Button asChild variant="outline" size="lg">
              <Link href={ROUTES.tools}>Use free tools</Link>
            </Button>
          </div>
          <div className={`${tierClass} border-2 border-primary`}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="m-0 text-h3 font-semibold">{PLANS.premium.name}</h3>
              <span className="inline-flex h-6 items-center rounded-sm bg-accent px-2 text-caption font-medium text-accent-foreground">
                For freelancers &amp; teams
              </span>
            </div>
            <p className={`m-0 ${priceClass}`}>
              ${PLANS.premium.priceMonthlyUsd}{" "}
              <small className="text-body font-normal tracking-normal text-muted-foreground">/ month</small>
            </p>
            <FeatureList items={PREMIUM_FEATURES} />
            {/* Checkout is not built yet. */}
            <Button size="lg" disabled>
              Get Premium
            </Button>
            <p className="-mt-2 mb-0 text-center text-body-sm text-muted-foreground">
              Premium sign-up opens soon. Prices in USD.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
