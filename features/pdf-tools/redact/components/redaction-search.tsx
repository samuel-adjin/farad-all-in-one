"use client";

import { useId, useState, type FormEvent } from "react";
import { Loader, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SearchState } from "../hooks/use-redact-pdf";
import type { SearchOptions } from "../utils/find-text";

type RedactionSearchProps = {
  search: SearchState;
  /** Matches from the current search that aren't marked yet. */
  pendingCount: number;
  onSearch: (query: string, options: SearchOptions) => void;
  onRedactAll: () => void;
};

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : word.endsWith("ch") ? `${word}es` : `${word}s`}`;

/** Finds a word or phrase throughout the document and marks every match. */
export function RedactionSearch({ search, pendingCount, onSearch, onRedactAll }: RedactionSearchProps) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [matchCase, setMatchCase] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSearch(query, { matchCase, wholeWord });
  };

  const pages = search.status === "done" ? new Set(search.matches.map((m) => m.pageIndex)).size : 0;

  return (
    <section aria-labelledby={`${id}-heading`} className="grid min-w-0 gap-2 rounded-md border border-border p-3">
      <h3 id={`${id}-heading`} className="m-0 text-label font-medium">
        Find text to redact
      </h3>
      <form onSubmit={submit} className="grid min-w-0 gap-2" role="search">
        <label htmlFor={`${id}-query`} className="sr-only">
          Word or phrase
        </label>
        <div className="flex min-w-0 gap-2">
          <input
            id={`${id}-query`}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, number, email…"
            autoComplete="off"
            spellCheck={false}
            className="h-9 w-full min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-body-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Button type="submit" variant="outline" size="sm" className="h-9 shrink-0" aria-disabled={search.status === "searching"}>
            {search.status === "searching" ? (
              <Loader className="animate-spin" aria-hidden="true" strokeWidth={1.75} />
            ) : (
              <Search aria-hidden="true" strokeWidth={1.75} />
            )}
            Find
          </Button>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-body-sm">
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={matchCase} onChange={(event) => setMatchCase(event.target.checked)} className="accent-primary" />
            Match case
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input type="checkbox" checked={wholeWord} onChange={(event) => setWholeWord(event.target.checked)} className="accent-primary" />
            Whole words only
          </label>
        </div>
      </form>

      {search.status === "error" ? (
        <p role="alert" className="m-0 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
          We couldn’t read the text in this file. You can still draw boxes by hand.
        </p>
      ) : null}

      {search.status === "done" ? (
        search.matches.length === 0 ? (
          <p className="m-0 text-body-sm text-muted-foreground">
            No matches for “{search.query}”. Scanned pages have no text to search; draw boxes over them instead.
          </p>
        ) : (
          <div className="grid gap-2">
            <p className="m-0 text-body-sm text-muted-foreground">
              {plural(search.matches.length, "match")} on {plural(pages, "page")}
              {pendingCount < search.matches.length ? ` · ${search.matches.length - pendingCount} already marked` : ""}.
            </p>
            {pendingCount > 0 ? (
              <Button size="sm" onClick={onRedactAll}>
                Redact all {plural(pendingCount, "match")}
              </Button>
            ) : null}
          </div>
        )
      ) : null}
    </section>
  );
}
