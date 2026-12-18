import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";
import { MobileMenu, type NavLink } from "./mobile-menu";
import { ThemeToggle } from "./theme-toggle";

const NAV: readonly NavLink[] = [
  { href: ROUTES.tools, label: "Tools" },
  { href: ROUTES.pricing, label: "Pricing" },
];

export function SiteHeader() {
  return (
    <header className="relative border-b border-border bg-background">
      <div className="wrap flex h-14 items-center justify-between gap-3 md:h-16 md:justify-start md:gap-8">
        <Link href={ROUTES.home} className="text-xl leading-none font-semibold tracking-[-0.03em] text-foreground no-underline">
          Inkwell
        </Link>
        <nav aria-label="Main" className="hidden flex-1 gap-1 md:flex">
          {NAV.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-2 text-label font-medium text-muted-foreground no-underline hover:bg-muted hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          {/* Sign-in and checkout are not built yet; this points at pricing for now. */}
          <Button asChild variant="outline">
            <Link href={ROUTES.pricing}>Get Premium</Link>
          </Button>
        </div>
        <MobileMenu links={NAV} />
      </div>
    </header>
  );
}
