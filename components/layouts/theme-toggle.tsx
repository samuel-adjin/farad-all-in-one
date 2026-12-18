"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { THEME_STORAGE_KEY } from "./theme-script";

export function ThemeToggle({ className }: { className?: string }) {
  const toggle = () => {
    const root = document.documentElement;
    const dark = root.classList.toggle("dark");
    try {
      localStorage.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light");
    } catch {
      // Storage can be unavailable (private mode); the toggle still works for this page.
    }
  };

  return (
    <Button variant="ghost" size="icon" className={className} onClick={toggle} aria-label="Switch light or dark theme">
      <Moon className="dark:hidden" aria-hidden="true" strokeWidth={1.75} />
      <Sun className="hidden dark:block" aria-hidden="true" strokeWidth={1.75} />
    </Button>
  );
}
