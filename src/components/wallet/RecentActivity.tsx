import Link from "next/link";
import { getTransactions } from "@/lib/api/wallet-data";
import { ErrorState, Skeleton } from "@/components/ui";
import { TransactionRow, transactionHref } from "./TransactionRow";

/** The Wallet's last five movements, with a link to the full history. */
export async function RecentActivity() {
  const res = await getTransactions("all", undefined, 5);

  return (
    <section aria-labelledby="recent-title">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="recent-title" className="text-lg font-semibold text-ink-900">
          Recent activity
        </h2>
        {res.ok && res.data.data.length > 0 && (
          <Link href="/app/wallet/history" className="inline-flex h-11 items-center text-sm font-semibold text-pine-700 underline-offset-4 hover:underline">
            See all
          </Link>
        )}
      </div>
      {!res.ok ? (
        <ErrorState title="Your activity didn't load" message={res.error.message} className="mt-2 rounded-2xl border border-sand-200" />
      ) : res.data.data.length === 0 ? (
        <p className="mt-2 rounded-xl bg-sand-50 px-4 py-3 text-sm text-ink-700">
          Nothing yet. Deposits, investments, payouts and withdrawals will show here.
        </p>
      ) : (
        <ul className="mt-1 divide-y divide-sand-200 border-y border-sand-200">
          {res.data.data.slice(0, 5).map((tx) => (
            <TransactionRow key={tx.id} tx={tx} href={transactionHref(tx.id)} />
          ))}
        </ul>
      )}
    </section>
  );
}

export function RecentActivitySkeleton() {
  return (
    <div>
      <Skeleton className="h-6 w-40" />
      <div className="mt-3 space-y-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    </div>
  );
}
