import type { Metadata } from "next";
import { Suspense } from "react";
import { getTransactions } from "@/lib/api/wallet-data";
import { isTransactionFilter } from "@/lib/wallet/format";
import type { TransactionFilter } from "@/types/wallet";
import { AppPage } from "@/components/app-shell/AppShell";
import { BackLink } from "@/components/app-shell/BackLink";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { ErrorState, Skeleton } from "@/components/ui";
import { HistoryView } from "@/components/wallet/HistoryView";

export const metadata: Metadata = { title: "History · Wallet" };

export default function HistoryPage({ searchParams }: PageProps<"/app/wallet/history">) {
  return (
    <AppPage>
      <BackLink fallback="/app/wallet" label="Wallet" />
      <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink-900">History</h1>
      <div className="mt-4">
        <Suspense fallback={<HistorySkeleton />}>
          <HistoryLoader searchParams={searchParams} />
        </Suspense>
      </div>
    </AppPage>
  );
}

async function HistoryLoader({ searchParams }: { searchParams: PageProps<"/app/wallet/history">["searchParams"] }) {
  const raw = (await searchParams).type;
  const type = Array.isArray(raw) ? raw[0] : raw;
  const filter: TransactionFilter = isTransactionFilter(type) ? type : "all";
  return (
    <SignedIn path={filter === "all" ? "/app/wallet/history" : `/app/wallet/history?type=${filter}`}>
      {() => <HistoryData filter={filter} />}
    </SignedIn>
  );
}

async function HistoryData({ filter }: { filter: TransactionFilter }) {
  const res = await getTransactions(filter);
  if (!res.ok) return <ErrorState title="Your history didn't load" message={res.error.message} />;
  // A new filter is a new list: the key resets Show more.
  return <HistoryView key={filter} filter={filter} initial={res.data} />;
}

function HistorySkeleton() {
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
