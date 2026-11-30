import type { Metadata } from "next";
import { Suspense } from "react";
import { AppPage, AppPageTitle } from "@/components/app-shell/AppShell";
import { ComingNext } from "@/components/app-shell/ComingNext";
import { SignedIn } from "@/components/app-shell/SignedIn";

export const metadata: Metadata = { title: "Portfolio" };

export default function Page() {
  return (
    <AppPage>
      <AppPageTitle>Portfolio</AppPageTitle>
      <Suspense fallback={null}>
        <SignedIn path="/app/portfolio">
          {() => (
            <ComingNext icon="chart" title="Your investments will show here">
              Each investment, its countdown and its payout will be listed here.
            </ComingNext>
          )}
        </SignedIn>
      </Suspense>
    </AppPage>
  );
}
