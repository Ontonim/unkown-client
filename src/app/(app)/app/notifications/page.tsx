import type { Metadata } from "next";
import { Suspense } from "react";
import { AppPage, AppPageTitle } from "@/components/app-shell/AppShell";
import { ComingNext } from "@/components/app-shell/ComingNext";
import { SignedIn } from "@/components/app-shell/SignedIn";

export const metadata: Metadata = { title: "Notifications" };

export default function Page() {
  return (
    <AppPage>
      <AppPageTitle>Notifications</AppPageTitle>
      <Suspense fallback={null}>
        <SignedIn path="/app/notifications">
          {() => (
            <ComingNext icon="bell" title="Notifications are coming here">
              Payouts, unlocks and updates will be listed here.
            </ComingNext>
          )}
        </SignedIn>
      </Suspense>
    </AppPage>
  );
}
