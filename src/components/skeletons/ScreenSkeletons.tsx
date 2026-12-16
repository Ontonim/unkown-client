import type { ReactNode } from "react";
import { AppPage } from "@/components/app-shell/AppShell";
import { AccountSummarySkeleton } from "@/components/home/AccountSummary";
import { PortfolioSummarySkeleton } from "@/components/portfolio/PortfolioSummaryCard";
import { cn } from "@/lib/utils/cn";
import { Skeleton } from "@/components/ui";
import { InvestmentRowsSkeleton } from "@/components/portfolio/InvestmentRowsSkeleton";
import { BalanceRowsSkeleton } from "@/components/wallet/BalanceRows";
import { RecentActivitySkeleton } from "@/components/wallet/RecentActivity";

/*
 * The placeholder for each app screen, shaped like the screen itself. Each
 * page uses its one as the Suspense fallback while its data loads, and the
 * route's loading.tsx shows the same one the moment a link is tapped, so a
 * tap always answers at once and nothing jumps when the data arrives.
 */

export function SecuritySkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-24 w-full rounded-2xl" />
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-32 w-full rounded-2xl" />
    </div>
  );
}

export function CompanySkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-11 w-20" />
      <div className="flex gap-4">
        <Skeleton className="size-16 rounded-lg" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
      <Skeleton className="h-40 w-full rounded-2xl" />
    </div>
  );
}

/** Explore's layout, row for row, so nothing jumps when the list arrives. */
export function ExploreSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-12 w-full" />
      <div className="flex gap-2 overflow-hidden">
        {["w-32", "w-44", "w-28", "w-36"].map((w) => (
          <Skeleton key={w} className={`h-11 shrink-0 rounded-full ${w}`} />
        ))}
      </div>
      <div className="flex gap-2">
        {["w-24", "w-24", "w-28"].map((w, i) => (
          <Skeleton key={i} className={`h-11 rounded-full ${w}`} />
        ))}
      </div>
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-11 w-36 rounded-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-52 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export function NotificationsSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-11 w-72 rounded-full" />
      <Skeleton className="h-4 w-20" />
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-20 w-full rounded-2xl" />
      ))}
    </div>
  );
}

export function HomeSkeleton() {
  return (
    <div className="space-y-10">
      <div className="space-y-6">
        <AccountSummarySkeleton />
        {/* The four round quick actions. */}
        <div className="flex justify-between gap-2 sm:justify-start sm:gap-8">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex w-[72px] flex-col items-center gap-1.5">
              <Skeleton className="size-14 rounded-full" />
              <Skeleton className="h-3 w-12" />
            </div>
          ))}
        </div>
      </div>
      <Skeleton className="h-24 w-full rounded-2xl" />
      <div>
        <Skeleton className="h-6 w-36" />
        <div className="mt-3 space-y-2">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-16 w-full rounded-2xl" />
        </div>
      </div>
      <div>
        <Skeleton className="h-6 w-40" />
        <div className="mt-3 flex gap-3 overflow-hidden lg:grid lg:grid-cols-3 lg:gap-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-64 w-[78%] max-w-[320px] shrink-0 rounded-2xl sm:w-[300px] lg:w-auto lg:max-w-none" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function InvestmentSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-6 w-16 rounded-full" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-40" />
      </div>
      <Skeleton className="h-44 w-full rounded-2xl" />
      <div className="space-y-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}

export function PortfolioSkeleton() {
  return (
    <div className="space-y-6">
      <PortfolioSummarySkeleton />
      <Skeleton className="h-[52px] w-64 rounded-full" />
      <InvestmentRowsSkeleton />
    </div>
  );
}


export function InvestSkeleton() {
  return (
    <div className="max-w-[40rem] space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-11 w-20" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-5 w-32" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-40 w-full rounded-2xl" />
    </div>
  );
}

export function ProductSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-11 w-20" />
      <div className="flex gap-4">
        <Skeleton className="size-20 rounded-2xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
      <Skeleton className="h-72 w-full rounded-2xl" />
    </div>
  );
}

export function AddressFormSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-11 w-48 rounded-full" />
      <Skeleton className="h-12 w-full" />
    </div>
  );
}

export function AddressesSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1].map((i) => (
        <Skeleton key={i} className="h-24 w-full" />
      ))}
    </div>
  );
}

export function DepositSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Skeleton className="h-14" />
        <Skeleton className="h-14" />
      </div>
      <div className="space-y-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
    </div>
  );
}

export function TransactionSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-9 w-48" />
      <Skeleton className="h-6 w-24 rounded-full" />
      <Skeleton className="mt-4 h-48 w-full" />
    </div>
  );
}

export function HistorySkeleton() {
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-10 w-24 rounded-full" />
        ))}
      </div>
      {[0, 1, 2, 3, 4].map((i) => (
        <Skeleton key={i} className="h-14 w-full" />
      ))}
    </div>
  );
}

export function WithdrawSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        {[0, 1].map((i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
      <Skeleton className="h-12 w-full" />
    </div>
  );
}

export function WalletSkeleton() {
  return (
    <div className="mt-0 space-y-8 lg:mt-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-8 lg:space-y-0">
      <div className="space-y-4">
        <BalanceRowsSkeleton />
        <Skeleton className="h-14 w-full rounded-2xl" />
      </div>
      <RecentActivitySkeleton />
    </div>
  );
}

export function AccountSkeleton() {
  return (
    <div className="mt-0 space-y-6 lg:mt-6">
      <Skeleton className="h-28 w-full rounded-3xl bg-navy-950!" />
      <div className="divide-y divide-sand-200 rounded-2xl border border-sand-200">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex min-h-16 items-center gap-3 px-4">
            <Skeleton className="size-10 shrink-0 rounded-xl" />
            <Skeleton className="h-4 w-40" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function WatchlistSkeleton() {
  return (
    <div className="mt-0 grid grid-cols-1 gap-4 md:grid-cols-2 lg:mt-6 xl:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-64 rounded-2xl" />
      ))}
    </div>
  );
}

/** A back link, then a screen's content. For screens reached from another one. */
export function BackLinkSkeleton() {
  return <Skeleton className="h-11 w-24" />;
}

/**
 * What a route's loading.tsx shows: the app's page frame with the screen's
 * skeleton inside, announced once to screen readers as loading.
 */
export function ScreenLoading({ title, back = false, task = false, children }: { title?: string; back?: boolean; task?: boolean; children: ReactNode }) {
  return (
    <AppPage>
      <div role="status" aria-live="polite" aria-busy="true">
        <span className="sr-only">Loading{title ? ` ${title}` : ""}…</span>
        {title && (
          <div aria-hidden="true" className="hidden lg:block">
            <Skeleton className="h-8 w-40" />
          </div>
        )}
        {back && <BackLinkSkeleton />}
        {/* `task`: the main column of a task screen (TaskLayout), so the loaded screen doesn't jump. */}
        <div className={cn(title ? "lg:mt-6" : back ? "mt-2" : undefined, task && "max-w-[40rem]")}>{children}</div>
      </div>
    </AppPage>
  );
}
