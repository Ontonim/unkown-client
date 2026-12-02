import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppPage, AppPageTitle } from "@/components/app-shell/AppShell";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { Icon, PullToRefresh } from "@/components/ui";
import { BalanceRows, BalanceRowsSkeleton } from "@/components/wallet/BalanceRows";
import { RecentActivity, RecentActivitySkeleton } from "@/components/wallet/RecentActivity";

export const metadata: Metadata = { title: "Wallet" };

export default function WalletPage() {
  return (
    <AppPage>
      <AppPageTitle>Wallet</AppPageTitle>
      <PullToRefresh>
        <div className="mt-0 space-y-8 lg:mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-8 lg:space-y-0">
          <div className="space-y-4">
            <Suspense fallback={<BalanceRowsSkeleton />}>
              <SignedIn path="/app/wallet">{() => <BalanceRows />}</SignedIn>
            </Suspense>
            <Link
              href="/app/wallet/addresses"
              className="flex min-h-14 items-center justify-between gap-4 rounded-2xl border border-sand-200 px-5 text-sm font-medium text-ink-900 transition-colors hover:border-pine-300 hover:bg-pine-50/60"
            >
              Withdrawal addresses
              <Icon name="arrowRight" className="size-4 text-pine-500" />
            </Link>
          </div>
          <Suspense fallback={<RecentActivitySkeleton />}>
            <SignedIn path="/app/wallet">{() => <RecentActivity />}</SignedIn>
          </Suspense>
        </div>
      </PullToRefresh>
    </AppPage>
  );
}
