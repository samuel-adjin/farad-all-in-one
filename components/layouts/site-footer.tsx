import Link from "next/link";
import { ROUTES } from "@/config/routes";

const LINKS = [
  { href: ROUTES.tools, label: "All tools" },
  { href: ROUTES.pricing, label: "Pricing" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border pt-10 pb-14 text-body-sm text-muted-foreground">
      <div className="wrap flex flex-wrap justify-between gap-6">
        <div>
          <span className="text-base font-semibold tracking-[-0.03em] text-foreground">Inkwell</span>
          <p className="mt-2 mb-0">PDF tools that keep your files yours.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-5">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="text-muted-foreground hover:text-foreground">
              {link.label}
            </Link>
          ))}
        </nav>
        <p className="m-0">© 2026 Inkwell</p>
      </div>
    </footer>
  );
}
