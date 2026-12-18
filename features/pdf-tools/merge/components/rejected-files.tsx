import { CircleAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileThumb } from "@/components/shared/file-thumb";
import type { RejectedFile } from "../hooks/use-merge-pdf";
import { formatBytes } from "@/features/pdf-tools/shared/utils/format";
import { MAX_MERGE_FILES } from "../utils/limits";

type RejectedFilesProps = {
  files: readonly RejectedFile[];
  limitBytes: number;
  onDismiss: (id: string) => void;
};

function reasonText(file: RejectedFile, limitBytes: number): string {
  switch (file.reason) {
    case "too-large":
      return `${formatBytes(file.size)} — over the ${formatBytes(limitBytes)} free limit. Not added.`;
    case "not-pdf":
      return "This isn’t a PDF file. Not added.";
    case "too-many":
      return `Only ${MAX_MERGE_FILES} files can be merged at once. Not added.`;
  }
}

export function RejectedFiles({ files, limitBytes, onDismiss }: RejectedFilesProps) {
  if (files.length === 0) return null;
  return (
    <ul className="grid list-none grid-cols-[minmax(0,1fr)] gap-2 p-0" aria-label="Files not added">
      {files.map((file) => (
        <li
          key={file.id}
          className="flex items-center gap-3 rounded-md border border-warning bg-warning-subtle p-3 shadow-sm"
        >
          <CircleAlert className="mx-1 size-5 shrink-0 text-warning" aria-hidden="true" strokeWidth={1.75} />
          <FileThumb />
          <div className="min-w-0 flex-1">
            <div className="truncate text-label font-medium">{file.name}</div>
            <div className="text-caption text-warning">{reasonText(file, limitBytes)}</div>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label={`Dismiss ${file.name}`} onClick={() => onDismiss(file.id)}>
            <X aria-hidden="true" strokeWidth={1.75} />
          </Button>
        </li>
      ))}
    </ul>
  );
}
