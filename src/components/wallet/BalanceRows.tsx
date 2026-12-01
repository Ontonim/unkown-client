import { withdrawalFeePercent } from "@/data/site";
import { getWalletSummary } from "@/lib/api/investor-data";
import { formatCents, formatShortDate } from "@/lib/utils/format";
import { ButtonLink, ErrorState, Skeleton } from "@/components/ui";
import { BalanceRowButton } from "./BalanceRowButton";

/**
 * The Wallet's top card: the total, Deposit and Withdraw, and the four parts
 * of the balance, so the investor always sees where every dollar is. Each
 * part opens a short sheet that explains it.
 */
export async function BalanceRows() {
  const res = await getWalletSummary();
  if (!res.ok) return <ErrorState title="Your wallet didn't load" message={res.error.message} className="rounded-2xl border border-sand-200" />;

  const w = res.data;
  const money = (cents: number) => formatCents(cents, w.currency);
  const rows = [
    {
      label: "Available",
      value: w.availableCents,
      note: "Ready to invest or withdraw",
      explain: `Money you can invest or withdraw now.${
        w.unwithdrawnProfitCents > 0 ? ` ${money(w.unwithdrawnProfitCents)} of it is profit: withdrawing profit has a ${withdrawalFeePercent}% fee on the profit part only.` : ""
      }`,
    },
    {
      label: "Locked, low risk",
      value: w.lockedLowRiskCents,
      note: w.nextUnlockAt ? `Next unlock ${formatShortDate(w.nextUnlockAt)}` : null,
      explain: "Money in Low risk investments. It comes back to Available, with any profit, when each one unlocks after 7 or 15 days.",
    },
    {
      label: "In high risk",
      value: w.inHighRiskCents,
      note: w.nextPayoutAt ? `Next payout ${formatShortDate(w.nextPayoutAt)}` : null,
      explain: "Money in High risk investments. Each one pays out to Available 24 hours after it starts, with a profit or a loss.",
    },
    {
      label: "Pending",
      value: w.pendingCents,
      note: "Deposits and withdrawals on their way",
      explain: "Deposits the blockchain hasn't confirmed yet, and withdrawals we haven't sent yet. Open History to see each one.",
    },
  ];

  return (
    <section aria-labelledby="wallet-total" className="rounded-2xl border border-sand-200">
      <div className="px-5 pt-5 pb-5">
        <p id="wallet-total" className="label-mono text-ink-400">
          Total
        </p>
        <p className="tabular mt-1 text-3xl font-semibold tracking-[-0.02em] text-ink-900">{money(w.totalCents)}</p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:flex">
          <ButtonLink href="/app/wallet/deposit">Deposit</ButtonLink>
          <ButtonLink href="/app/wallet/withdraw" variant="secondary">
            Withdraw
          </ButtonLink>
        </div>
      </div>
      <ul className="divide-y divide-sand-200 border-t border-sand-200">
        {rows.map((r) => (
          <li key={r.label}>
            <BalanceRowButton label={r.label} value={money(r.value)} note={r.note} explain={r.explain} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function BalanceRowsSkeleton() {
  return (
    <div className="rounded-2xl border border-sand-200 p-5">
      <Skeleton className="h-3 w-16" />
      <Skeleton className="mt-3 h-8 w-40" />
      <div className="mt-4 grid grid-cols-2 gap-2 sm:flex">
        <Skeleton className="h-11 rounded-full sm:w-28" />
        <Skeleton className="h-11 rounded-full sm:w-28" />
      </div>
      <div className="mt-6 space-y-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}
