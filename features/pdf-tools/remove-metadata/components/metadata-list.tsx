import type { MetadataReport } from "../utils/strip-metadata";

type Row = { label: string; value: string };

function rows(report: MetadataReport): Row[] {
  const list: Row[] = report.fields.map(({ label, value }) => ({ label, value }));
  if (report.revisions > 1) {
    const earlier = report.revisions - 1;
    list.push({ label: "Edit history", value: `${earlier} earlier saved ${earlier === 1 ? "version" : "versions"}` });
  }
  if (report.hasXmp) list.push({ label: "XMP metadata", value: "Embedded" });
  if (report.hasPieceInfo) list.push({ label: "Editing app data", value: "Embedded" });
  if (report.hasDocumentId) list.push({ label: "Document ID", value: "Present" });
  return list;
}

export function MetadataList({ report }: { report: MetadataReport }) {
  return (
    <section aria-labelledby="metadata-found" className="grid gap-2">
      <h2 id="metadata-found" className="m-0 text-label font-semibold">
        Found in this file — all of it will be removed
      </h2>
      <dl className="m-0 grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-4 rounded-md border border-border text-body-sm">
        {rows(report).map((row) => (
          <div key={row.label} className="col-span-2 grid grid-cols-subgrid border-b border-border px-3 py-2 last:border-b-0">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="m-0 truncate font-medium" title={row.value}>
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
