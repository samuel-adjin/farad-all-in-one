import type { Metadata } from "next";
import { Hero } from "@/features/home/components/hero";
import { PrivacySection } from "@/features/home/components/privacy-section";
import { ToolsGrid } from "@/features/home/components/tools-grid";
import { ROUTES } from "@/config/routes";

export const metadata: Metadata = {
  alternates: { canonical: ROUTES.home },
};

export default function HomePage() {
  return (
    <main>
      <Hero />
      <ToolsGrid />
      <PrivacySection />
    </main>
  );
}
