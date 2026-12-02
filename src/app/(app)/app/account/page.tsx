import type { Metadata } from "next";
import { Suspense } from "react";
import { AppPage, AppPageTitle } from "@/components/app-shell/AppShell";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { AccountOverview } from "@/components/account/AccountOverview";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <AppPage>
      <AppPageTitle>Account</AppPageTitle>
      <div className="mt-0 lg:mt-6">
        <Suspense fallback={<Skeleton className="h-28 w-full rounded-3xl bg-pine-900!" />}>
          <SignedIn path="/app/account">{(user) => <AccountOverview user={user} />}</SignedIn>
        </Suspense>
      </div>
    </AppPage>
  );
}
