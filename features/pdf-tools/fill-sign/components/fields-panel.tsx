"use client";

import { useId } from "react";
import { Check, CircleAlert, Info, Loader, Signature } from "lucide-react";
import type { FillSignController } from "../hooks/use-fill-sign";
import { countFilled, isFilled } from "../utils/form-values";

/** Every form field in reading order; picking one shows its page and focuses it. */
export function FieldsPanel({ fill }: { fill: FillSignController }) {
  const id = useId();
  const { filled, total } = countFilled(fill.fields, fill.values);

  return (
    <section aria-labelledby={`${id}-title`} className="grid gap-2 rounded-md border border-border bg-background p-3 md:p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id={`${id}-title`} className="m-0 text-label font-semibold">
          Form fields
        </h2>
        {fill.fieldsStatus === "ready" && total > 0 ? (
          <span className="text-body-sm text-muted-foreground">
            <span className="font-mono text-foreground">{filled}</span> of <span className="font-mono text-foreground">{total}</span> filled
          </span>
        ) : null}
      </div>

      {fill.fieldsStatus === "reading" ? (
        <p role="status" className="m-0 flex items-center gap-2 text-body-sm text-muted-foreground">
          <Loader className="size-4 animate-spin" aria-hidden="true" strokeWidth={1.75} />
          Looking for form fields…
        </p>
      ) : fill.fieldsStatus === "error" ? (
        <p className="m-0 text-body-sm text-muted-foreground">
          We couldn’t read this PDF’s form fields. You can still add text, the date and your signature anywhere.
        </p>
      ) : fill.fieldsStatus === "ready" && fill.fields.length === 0 ? (
        <p className="m-0 text-body-sm text-muted-foreground">
          This PDF has no fillable fields. Click anywhere on the page to type, for example on a blank line.
        </p>
      ) : fill.fieldsStatus === "ready" ? (
        <>
          {fill.hasXfa ? (
            <p className="m-0 flex gap-2 rounded-md bg-warning-subtle px-3 py-2 text-body-sm">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
              <span>This form was made for Adobe’s XFA format. Fill it here and check the result in your PDF reader.</span>
            </p>
          ) : null}
          <ul className="m-0 grid max-h-64 list-none gap-1 overflow-y-auto p-0" aria-label="Fields in this form">
            {fill.fields.map((field) => {
              const problem = fill.problems.get(field.name);
              const done = field.kind !== "signature" && isFilled(fill.values[field.name]);
              const page = (field.widgets[0]?.pageIndex ?? 0) + 1;
              return (
                <li key={field.name}>
                  <button
                    type="button"
                    onClick={() => fill.focusField(field)}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-body-sm hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    {problem ? (
                      <CircleAlert className="size-4 shrink-0 text-destructive" aria-hidden="true" strokeWidth={1.75} />
                    ) : field.kind === "signature" ? (
                      <Signature className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" strokeWidth={1.75} />
                    ) : done ? (
                      <Check className="size-4 shrink-0 text-success" aria-hidden="true" strokeWidth={1.75} />
                    ) : (
                      <span className="size-4 shrink-0 rounded-full border border-input" aria-hidden="true" />
                    )}
                    <span className="min-w-0 flex-1 truncate">
                      {field.label}
                      {field.required ? <span className="text-destructive"> *</span> : null}
                      <span className="sr-only">
                        {field.required ? ", required" : ""}
                        {field.kind === "signature" ? ", signature field" : done ? ", filled" : ", empty"}
                        {problem ? `. ${problem}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-caption text-muted-foreground">p. {page}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {fill.problems.size > 0 ? (
            <p role="alert" className="m-0 text-body-sm text-destructive">
              Some fields use characters standard PDF fonts can’t show. Change the fields marked in red before saving.
            </p>
          ) : null}
          <label className="mt-1 flex cursor-pointer items-start gap-2 border-t border-border pt-3 text-body-sm">
            <input
              type="checkbox"
              checked={fill.flatten}
              onChange={(event) => fill.setFlatten(event.target.checked)}
              className="mt-0.5 size-4 accent-primary"
            />
            <span>
              <span className="font-medium">Flatten form</span>
              <span className="block text-muted-foreground">Fields become part of the page and can’t be changed after download.</span>
            </span>
          </label>
        </>
      ) : null}
    </section>
  );
}
