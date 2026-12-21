import Link from "next/link";
import { landingPath, landingSiblings, type LandingPage } from "../registry";

const TITLES: Record<LandingPage["family"], string> = {
  "compress-size": "Compress to another size",
  "resize-size": "Resize to another size",
  "passport-country": "Photos for other countries",
  device: "On your phone",
};

type LandingLinksProps = {
  family: LandingPage["family"];
  /** The current page, left out of the list. */
  exceptSlug?: string;
  /** Link back to the main tool, shown first. */
  parent?: { href: string; label: string };
};

/** Internal links between related landing pages, so people and crawlers can find them. */
export function LandingLinks({ family, exceptSlug, parent }: LandingLinksProps) {
  const pages = landingSiblings(family, exceptSlug);
  if (!pages.length && !parent) return null;
  const id = `links-${family}`;
  return (
    <nav aria-labelledby={id}>
      <h2 id={id} className="m-0 mb-3 text-h3 font-semibold">
        {TITLES[family]}
      </h2>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {parent ? (
          <li>
            <Link
              href={parent.href}
              className="inline-flex h-9 items-center rounded-full border border-primary bg-accent px-3.5 text-label font-medium text-accent-foreground no-underline"
            >
              {parent.label}
            </Link>
          </li>
        ) : null}
        {pages.map((page) => (
          <li key={page.slug}>
            <Link
              href={landingPath(page)}
              className="inline-flex h-9 items-center rounded-full border border-border bg-card px-3.5 text-label font-medium text-foreground no-underline hover:border-input"
            >
              {page.heading}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
