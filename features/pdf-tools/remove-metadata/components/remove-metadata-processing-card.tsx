import { Loader } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrivacyNote } from "@/components/shared/privacy-note";

export function RemoveMetadataProcessingCard({ onCancel }: { onCancel: () => void }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm md:rounded-xl" aria-busy="true">
      <div className="flex items-center gap-3 px-4 py-7 md:px-8 md:py-10">
        <Loader className="size-6 animate-spin text-primary" aria-hidden="true" strokeWidth={1.75} />
        <h2 className="m-0 text-h3 font-semibold">Removing metadata…</h2>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-background p-3 md:px-5 md:py-4">
        <PrivacyNote title="Working in your browser.">Keep this tab open.</PrivacyNote>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
