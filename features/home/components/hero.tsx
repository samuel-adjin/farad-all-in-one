import Link from "next/link";
import { CircleCheck, Clock, Lock, Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { ToolChip } from "@/components/shared/tool-chip";
import { PLANS } from "@/config/plans";
import { ROUTES } from "@/config/routes";
import { getTool } from "@/config/tools";
import { formatBytes } from "@/lib/format";

const QUICK_TOOLS = ["merge", "compress", "pdf-to-word", "sign"];

export function Hero() {
  return (
    <section className="pt-8 pb-12 md:pt-18 md:pb-22">
      <div className="wrap grid items-center gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)] lg:gap-16">
        <div>
          <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-success-subtle px-2.5 text-body-sm font-medium text-success">
            <Lock className="size-4" aria-hidden="true" strokeWidth={1.75} />
            Most tools run in your browser
          </span>
          <h1 className="mt-4 mb-0 text-display-mobile font-semibold md:mt-5 lg:text-display">
            Quick PDF tools that keep your files private.
          </h1>
          <p className="mt-3.5 mb-0 max-w-[520px] text-base leading-6 text-muted-foreground md:mt-5 md:text-body-lg">
            Merge, split, compress, convert and sign PDFs for free, with no account. Most tools work entirely on your
            device, so your documents are never uploaded.
          </p>
          <div className="mt-7 flex flex-wrap gap-2" aria-label="Popular tools" role="group">
            {QUICK_TOOLS.map((id) => {
              const tool = getTool(id);
              return tool ? <ToolChip key={id} icon={tool.icon} label={tool.name} href={tool.href} /> : null;
            })}
          </div>
          <div className="mt-5 flex flex-col gap-3 md:mt-8 md:flex-row md:flex-wrap md:gap-6">
            <PrivacyNote icon={CircleCheck} title="No sign-up">
              for any free tool
            </PrivacyNote>
            <PrivacyNote icon={Clock} title="60-minute">
              auto-delete for uploads
            </PrivacyNote>
          </div>
        </div>

        <div className="grid justify-items-center gap-3 rounded-xl border-[1.5px] border-dashed border-input bg-card px-4 py-7 text-center shadow-sm md:px-8 md:py-14">
          <div className="grid size-12 place-items-center rounded-lg bg-accent text-accent-foreground">
            <Upload className="size-6" aria-hidden="true" strokeWidth={1.75} />
          </div>
          <p className="m-0 text-[17px] leading-6 font-semibold">Combine PDFs into one file</p>
          <p className="m-0 text-body-sm text-muted-foreground">Merge PDF is ready now. More tools are on the way.</p>
          <Button asChild size="lg" className="mt-2">
            <Link href={ROUTES.mergePdf}>
              <Plus aria-hidden="true" strokeWidth={1.75} />
              Choose files
            </Link>
          </Button>
          <p className="m-0 text-body-sm text-muted-foreground">PDF · up to {formatBytes(PLANS.free.maxFileBytes)} free</p>
          <PrivacyNote className="mt-2" title="Processed in your browser">
            for most tools
          </PrivacyNote>
        </div>
      </div>
    </section>
  );
}
