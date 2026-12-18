import Link from "next/link";
import { Check, Cloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/config/plans";
import { ROUTES } from "@/config/routes";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";

const BENEFITS = [
  "Large files, scans and photo-heavy PDFs",
  `${PLANS.premium.storageLabel} storage, folders and version history`,
  "Signature requests with audit certificates",
  "No ads",
];

/** Shown only after a free limit is hit, with a free way forward. */
export function LargeFileUpsell() {
  return (
    <section
      aria-labelledby="large-file-upsell-title"
      className="mt-1 grid gap-4 rounded-lg border border-border bg-card p-4 shadow-sm md:p-6"
    >
      <span className="inline-flex w-max items-center gap-1.5 rounded-sm bg-accent px-2 py-1 text-caption font-medium text-accent-foreground">
        <Cloud className="size-4" aria-hidden="true" strokeWidth={1.75} />
        Premium
      </span>
      <h3 id="large-file-upsell-title" className="m-0 text-h3 font-semibold">
        Merge files up to {formatBytes(PLANS.premium.maxFileBytes)} with Premium
      </h3>
      <ul className="grid list-none gap-2 p-0">
        {BENEFITS.map((benefit) => (
          <li key={benefit} className="flex items-start gap-2 text-label">
            <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" strokeWidth={1.75} />
            <span>{benefit}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-[28px] leading-8 font-semibold tracking-[-0.02em]">
          ${PLANS.premium.priceMonthlyUsd}{" "}
          <small className="text-label font-normal tracking-normal text-muted-foreground">/ month · cancel anytime</small>
        </p>
        <div className="flex flex-wrap gap-2">
          {/* Compress and checkout routes are not built yet. */}
          <Button variant="ghost" disabled>
            Compress it first — free
          </Button>
          <Button asChild>
            <Link href={ROUTES.pricing}>Get Premium</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
