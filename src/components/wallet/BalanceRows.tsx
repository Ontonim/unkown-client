import { getWalletSummary } from "@/lib/api/investor-data";
import { formatCents, formatShortDate } from "@/lib/utils/format";
import { ErrorState, Skeleton } from "@/components/ui";

/** The four parts of the balance, so the investor always sees where every dollar is. */
export async function BalanceRows() {
  const res = await getWalletSummary();
  if (!res.ok) return <ErrorState title="Your wallet didn't load" message={res.error.message} />;

  const w = res.data;
  const money = (cents: number) => formatCents(cents, w.currency);
  const rows = [
    { label: "Available", value: w.availableCents, note: "Ready to invest or withdraw" },
    { label: "Locked, low risk", value: w.lockedLowRiskCents, note: w.nextUnlockAt ? `Next unlock ${formatShortDate(w.nextUnlockAt)}` : null },
    { label: "In high risk", value: w.inHighRiskCents, note: w.nextPayoutAt ? `Next payout ${formatShortDate(w.nextPayoutAt)}` : null },
    { label: "Pending", value: w.pendingCents, note: "Deposits and withdrawals on their way" },
  ];

  return (
    <section aria-labelledby="wallet-total" className="rounded-2xl border border-sand-200">
      <div className="px-5 pt-5 pb-4">
        <p id="wallet-total" className="label-mono text-ink-400">Total</p>
        <p className="tabular mt-1 text-3xl font-semibold tracking-[-0.02em] text-ink-900">{money(w.totalCents)}</p>
      </div>
      <dl className="divide-y divide-sand-200 border-t border-sand-200">
        {rows.map((r) => (
          <div key={r.label} className="flex items-start justify-between gap-4 px-5 py-3.5">
            <dt className="min-w-0">
              <span className="block text-sm font-medium text-ink-900">{r.label}</span>
              {r.note && <span className="mt-0.5 block text-xs text-ink-500">{r.note}</span>}
            </dt>
            <dd className="tabular text-sm font-semibold text-ink-900">{money(r.value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function BalanceRowsSkeleton() {
  return (
    <div className="rounded-2xl border border-sand-200 p-5">
      <Skeleton className="h-3 w-16" />
      <Skeleton className="mt-3 h-8 w-40" />
      <div className="mt-6 space-y-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-5 w-full" />
        ))}
      </div>
    </div>
  );
}
