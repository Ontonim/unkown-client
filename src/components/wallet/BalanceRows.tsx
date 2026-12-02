import { connection } from "next/server";
import { withdrawalFeePercent } from "@/data/site";
import { getWalletSummary } from "@/lib/api/investor-data";
import { formatCents, formatShortDate } from "@/lib/utils/format";
import { ButtonLink, CountUpMoney, ErrorState, Skeleton } from "@/components/ui";
import { BrandPanel, PanelEyebrow } from "@/components/app-shell/BrandPanel";
import { cn } from "@/lib/utils/cn";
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
  // The unlock and payout dates show the year only when it isn't this year, which reads
  // the clock: render per request, not at prerender.
  await connection();
  const money = (cents: number) => formatCents(cents, w.currency);
  const rows = [
    {
      label: "Available",
      dot: "bg-lime-400",
      value: w.availableCents,
      note: "Ready to invest or withdraw",
      explain: `Money you can invest or withdraw now.${
        w.unwithdrawnProfitCents > 0 ? ` ${money(w.unwithdrawnProfitCents)} of it is profit: withdrawing profit has a ${withdrawalFeePercent}% fee on the profit part only.` : ""
      }`,
    },
    {
      label: "Locked, low risk",
      dot: "bg-pine-300",
      value: w.lockedLowRiskCents,
      note: w.nextUnlockAt ? `Next unlock ${formatShortDate(w.nextUnlockAt)}` : null,
      explain: "Money in Low risk investments. It comes back to Available, with any profit, when each one unlocks after 7 or 15 days.",
    },
    {
      label: "In high risk",
      dot: "bg-caution-400",
      value: w.inHighRiskCents,
      note: w.nextPayoutAt ? `Next payout ${formatShortDate(w.nextPayoutAt)}` : null,
      explain: "Money in High risk investments. Each one pays out to Available 24 hours after it starts, with a profit or a loss.",
    },
    {
      label: "Pending",
      dot: "bg-sand-300",
      value: w.pendingCents,
      note: "Deposits and withdrawals on their way",
      explain: "Deposits the blockchain hasn't confirmed yet, and withdrawals we haven't sent yet. Open History to see each one.",
    },
  ];

  return (
    <section aria-labelledby="wallet-total" className="overflow-hidden rounded-3xl border border-sand-200">
      <BrandPanel className="p-6 sm:p-7">
        <PanelEyebrow id="wallet-total">Total balance</PanelEyebrow>
        <p className="tabular mt-2 text-4xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">
          <CountUpMoney cents={w.totalCents} currency={w.currency} />
        </p>
        {/* Where the money is, as one bar in the same colours as the rows below. Decorative: the rows say it in words. */}
        {w.totalCents > 0 && (
          <div aria-hidden="true" className="mt-5 flex h-2 gap-0.5 overflow-hidden rounded-full bg-white/10">
            {rows.map((r) =>
              r.value > 0 ? <span key={r.label} className={cn("h-full", r.dot)} style={{ width: `${(r.value / w.totalCents) * 100}%` }} /> : null,
            )}
          </div>
        )}
        <div className="mt-6 grid grid-cols-2 gap-2 sm:flex">
          <ButtonLink href="/app/wallet/deposit" variant="accent">
            Deposit
          </ButtonLink>
          <ButtonLink href="/app/wallet/withdraw" variant="light">
            Withdraw
          </ButtonLink>
        </div>
      </BrandPanel>
      <ul className="divide-y divide-sand-200 bg-white">
        {rows.map((r) => (
          <li key={r.label}>
            <BalanceRowButton label={r.label} value={money(r.value)} note={r.note} explain={r.explain} dot={r.dot} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function BalanceRowsSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-sand-200">
      <div className="bg-pine-900 p-6 sm:p-7">
        <Skeleton className="h-3 w-24 bg-white/10!" />
        <Skeleton className="mt-3 h-10 w-44 bg-white/10!" />
        <Skeleton className="mt-5 h-2 w-full rounded-full bg-white/10!" />
        <div className="mt-6 grid grid-cols-2 gap-2 sm:flex">
          <Skeleton className="h-11 rounded-full bg-white/10! sm:w-28" />
          <Skeleton className="h-11 rounded-full bg-white/10! sm:w-28" />
        </div>
      </div>
      <div className="space-y-4 p-5">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}
