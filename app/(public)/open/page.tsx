import type { Metadata } from "next";
import { OpenShared } from "@/features/open-shared";

// Only reached from the share sheet or "Open with"; not useful in search results.
export const metadata: Metadata = {
  title: "Open a file",
  robots: { index: false, follow: false },
};

export default function OpenPage() {
  return (
    <main className="wrap pb-22">
      <div className="mx-auto grid max-w-[640px] gap-6 pt-5 md:pt-10">
        <h1 className="m-0 text-[30px] leading-9 font-semibold tracking-[-0.03em] md:text-h1">Open a file</h1>
        <OpenShared />
      </div>
    </main>
  );
}
