import Link from "next/link";
import { guidePath } from "../paths";
import { GUIDES } from "../articles";

/** List of every guide. */
export function GuidesIndex() {
  return (
    <main className="wrap pb-22">
      <div className="mx-auto max-w-[720px] pt-5 pb-4 md:pt-10 md:pb-7">
        <h1 className="m-0 text-[30px] leading-9 font-semibold tracking-[-0.03em] md:text-h1">Guides</h1>
        <p className="mt-3 mb-0 text-base leading-6 text-muted-foreground md:text-body-lg">
          Short, practical answers to everyday document and photo questions.
        </p>
      </div>
      <ul className="mx-auto grid max-w-[720px] list-none gap-3 p-0">
        {GUIDES.map((guide) => (
          <li key={guide.slug}>
            <Link
              href={guidePath(guide)}
              className="grid gap-1 rounded-lg border border-border bg-card p-4 text-foreground no-underline hover:border-input hover:shadow-sm"
            >
              <span className="text-base font-semibold">{guide.title}</span>
              <span className="text-body-sm text-muted-foreground">{guide.description}</span>
              <span className="text-caption text-muted-foreground">{guide.readingMinutes} min read</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
