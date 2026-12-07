import Link from "next/link";
import { getInvestment } from "@/lib/api/portfolio-data";
import { getTransactions } from "@/lib/api/wallet-data";
import type { WalletTransaction } from "@/types/wallet";
import { ErrorState, Skeleton } from "@/components/ui";
import { TransactionRow, transactionHref } from "./TransactionRow";

const PHONE_ROWS = 5;
const DESKTOP_ROWS = 8;

/** The product each investment and payout belongs to, so two "Investment −$100" rows can be told apart. */
async function productNames(txs: WalletTransaction[]): Promise<Map<string, string>> {
  const ids = [...new Set(txs.map((t) => t.investmentId).filter((id): id is string => id !== null))];
  const found = await Promise.all(ids.map(async (id) => [id, await getInvestment(id)] as const));
  return new Map(found.flatMap(([id, res]) => (res.ok ? [[id, res.data.product.name] as [string, string]] : [])));
}

/**
 * The Wallet's latest movements, with a link to the full history: anything
 * still on its way first, then the newest. Five rows on phones, eight on
 * desktop where the column beside it is tall.
 */
export async function RecentActivity() {
  // Twenty, so a pending transfer older than the newest few still shows at the top.
  const res = await getTransactions("all", undefined, 20);
  const all = res.ok ? res.data.data : [];
  // Fees follow their transfer in time order; only the transfers themselves are pinned.
  const pinned = (t: WalletTransaction) => t.status === "pending" && !t.type.endsWith("_fee");
  const rows = [...all.filter(pinned), ...all.filter((t) => !pinned(t))].slice(0, DESKTOP_ROWS);
  const names = await productNames(rows);

  return (
    <section aria-labelledby="recent-title">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="recent-title" className="text-lg font-semibold text-ink-900">
          Recent activity
        </h2>
        {res.ok && all.length > 0 && (
          <Link href="/app/wallet/history" className="inline-flex h-11 items-center text-sm font-semibold text-navy-700 underline-offset-4 hover:underline">
            See all
          </Link>
        )}
      </div>
      {!res.ok ? (
        <ErrorState title="Your activity didn't load" message={res.error.message} className="mt-2 rounded-2xl border border-sand-200" />
      ) : all.length === 0 ? (
        <p className="mt-2 rounded-xl bg-sand-50 px-4 py-3 text-sm text-ink-700">
          Nothing yet. Deposits, investments, payouts and withdrawals will show here.
        </p>
      ) : (
        <ul className="mt-1 divide-y divide-sand-200 border-y border-sand-200">
          {rows.map((tx, i) => (
            <TransactionRow
              key={tx.id}
              tx={tx}
              href={transactionHref(tx.id)}
              productName={tx.investmentId ? names.get(tx.investmentId) : undefined}
              className={i >= PHONE_ROWS ? "hidden lg:block" : undefined}
            />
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
