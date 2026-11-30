import type { Metadata } from "next";
import { Suspense } from "react";
import { AppPage, AppPageTitle } from "@/components/app-shell/AppShell";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { BalanceRows, BalanceRowsSkeleton } from "@/components/wallet/BalanceRows";

export const metadata: Metadata = { title: "Wallet" };

export default function WalletPage() {
  return (
    <AppPage>
      <AppPageTitle>Wallet</AppPageTitle>
      <div className="mt-0 lg:mt-6">
        <Suspense fallback={<BalanceRowsSkeleton />}>
          <SignedIn path="/app/wallet">{() => <BalanceRows />}</SignedIn>
        </Suspense>
      </div>
    </AppPage>
  );
}
