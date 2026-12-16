import Link from "next/link";
import { connection } from "next/server";
import { withdrawalFeePercent } from "@/data/site";
import { getWalletSummary } from "@/lib/api/investor-data";
import { getTransactions } from "@/lib/api/wallet-data";
import type { WalletTransaction } from "@/types/wallet";
import { formatCents, formatShortDate } from "@/lib/utils/format";
import { ButtonLink, CountUpMoney, ErrorState, Skeleton } from "@/components/ui";
import { BrandPanel, PanelEyebrow } from "@/components/app-shell/BrandPanel";
import { cn } from "@/lib/utils/cn";
import { BalanceRow } from "./BalanceRow";
import { TransactionRow, transactionHref } from "./TransactionRow";
import { WithdrawToCard } from "./WithdrawToCard";

const linkClass = "font-semibold text-navy-700 underline-offset-4 hover:underline";
/** A link inside a dark tile. */
const darkLinkClass = "font-semibold text-white underline underline-offset-4 decoration-white/30 hover:decoration-white";

/** "1 deposit arriving · 1 withdrawal being sent", so Pending says which way the money is going. */
function pendingNote(pending: WalletTransaction[], pendingCents: number, unlisted: boolean): string {
  if (pendingCents <= 0) return "Nothing on its way";
  const count = (type: WalletTransaction["type"]) => pending.filter((t) => t.type === type).length;
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const parts = [
    count("deposit") > 0 && `${plural(count("deposit"), "deposit")} arriving`,
    count("withdrawal") > 0 && `${plural(count("withdrawal"), "withdrawal")} being sent`,
  ].filter(Boolean);
  if (parts.length === 0) return "Deposits and withdrawals on their way";
  return unlisted ? `${parts.join(" · ")}, and older ones` : parts.join(" · ");
}

/**
 * The Wallet's top card: the total, Deposit and Withdraw, and the four parts
 * of the balance, so the investor always sees where every dollar is. Each
 * part's ⓘ opens a short sheet that explains it; Pending's lists the
 * transfers on their way and links to History.
 */
export async function BalanceRows() {
  // The newest movements, for what Pending is made of (the same read as Recent activity).
  const [res, recent] = await Promise.all([getWalletSummary(), getTransactions("all", undefined, 20)]);
  if (!res.ok) return <ErrorState title="Your wallet didn't load" message={res.error.message} className="rounded-2xl border border-sand-200" />;

  const w = res.data;
  // The unlock and payout dates show the year only when it isn't this year, which reads
  // the clock: render per request, not at prerender.
  await connection();
  const money = (cents: number) => formatCents(cents, w.currency);
  const pendingAll = recent.ok ? recent.data.data.filter((t) => t.status === "pending") : [];
  const pending = pendingAll.filter((t) => !t.type.endsWith("_fee"));
  // Only the newest twenty are read: what is pending beyond them is named, not hidden.
  const unlistedCents = Math.max(0, w.pendingCents - pendingAll.reduce((n, t) => n + Math.abs(t.amountCents), 0));
  const rows = [
    {
      label: "Available",
      dot: "bg-green-400",
      value: w.availableCents,
      note:
        w.availableCents > 0 ? (
          <>
            Ready to use.{" "}
            <Link href="/app/explore" className={cn("-my-1 inline-flex min-h-6 items-center", darkLinkClass)}>
              Invest it
            </Link>
          </>
        ) : null,
      explain: `Money you can invest or withdraw now.${
        w.unwithdrawnProfitCents > 0 ? ` ${money(w.unwithdrawnProfitCents)} of it is profit: withdrawing profit has a ${withdrawalFeePercent}% fee on the profit part only.` : ""
      }`,
    },
    {
      label: "Low risk",
      dot: "bg-navy-300",
      value: w.lockedLowRiskCents,
      note: w.nextUnlockAt ? `Next unlock ${formatShortDate(w.nextUnlockAt)}` : null,
      explain: "Money in Low risk investments. It comes back to Available, with any profit, when each one unlocks after 7 or 15 days.",
    },
    {
      label: "High risk",
      dot: "bg-caution-400",
      value: w.inHighRiskCents,
      note: w.nextPayoutAt
        ? `Next payout ${formatShortDate(w.nextPayoutAt)}`
        : w.inHighRiskCents > 0
          ? "Pays out 24 hours after each one starts"
          : null,
      explain: "Money in High risk investments. Each one pays out to Available 24 hours after it starts, with a profit or a loss.",
    },
    {
      label: "Pending",
      dot: "bg-sand-300",
      value: w.pendingCents,
      note: pendingNote(pending, w.pendingCents, unlistedCents > 0),
      explain: "Deposits the blockchain hasn't confirmed yet, and withdrawals we haven't sent yet.",
      details: (
        <>
          {pending.length > 0 && (
            <ul className="divide-y divide-sand-200 border-y border-sand-200">
              {pending.map((tx) => (
                <TransactionRow key={tx.id} tx={tx} href={transactionHref(tx.id)} />
              ))}
            </ul>
          )}
          {unlistedCents > 0 && pending.length > 0 && (
            <p className="mt-3 text-sm text-ink-700">
              <span className="tabular font-semibold">{money(unlistedCents)}</span> more is in older transfers.
            </p>
          )}
          <Link href="/app/wallet/history" className={cn("mt-1 inline-flex h-11 items-center text-sm", linkClass)}>
            See all in History
          </Link>
        </>
      ),
    },
  ];

  return (
    <section aria-labelledby="wallet-total">
      <BrandPanel className="rounded-3xl p-5 pt-6 sm:p-7">
        <PanelEyebrow id="wallet-total">Total balance</PanelEyebrow>
        <p className="tabular mt-1 text-[44px] leading-tight font-semibold tracking-[-0.035em] text-white sm:text-6xl">
          <CountUpMoney cents={w.totalCents} currency={w.currency} fractionClassName="text-navy-300" />
        </p>
        <p className="mt-1 text-sm text-navy-200">
          {w.availableCents > 0 ? (
            <>
              <span className="tabular font-semibold text-white">{money(w.availableCents)}</span> ready to invest or withdraw. Fees only on profit.
            </>
          ) : (
            "Add money to start investing."
          )}
        </p>
        {/* Where the money is, as one bar in the same colours as the tiles below. Decorative: the tiles say it in words. */}
        {w.totalCents > 0 && (
          <div aria-hidden="true" className="mt-5 flex h-2 gap-0.5 overflow-hidden rounded-full bg-white/10">
            {rows.map((r) =>
              r.value > 0 ? <span key={r.label} className={cn("h-full", r.dot)} style={{ width: `${(r.value / w.totalCents) * 100}%` }} /> : null,
            )}
          </div>
        )}
        <div className="mt-6 grid grid-cols-2 gap-2">
          <ButtonLink href="/app/wallet/deposit" variant="accent">
            Deposit
          </ButtonLink>
          <ButtonLink href="/app/wallet/withdraw" variant="light" className="bg-white/[0.06] backdrop-blur-md">
            Withdraw
          </ButtonLink>
        </div>
        {/* Where the money goes out, then where every dollar is: all on the one dark surface, as one object. */}
        <div className="mt-5">
          <WithdrawToCard />
        </div>
        <ul className="mt-2 grid grid-cols-2 gap-2">
          {rows.map((r) => (
            <li key={r.label}>
              <BalanceRow label={r.label} value={money(r.value)} note={r.note} explain={r.explain} dot={r.dot} details={"details" in r ? r.details : undefined} />
            </li>
          ))}
        </ul>
      </BrandPanel>
    </section>
  );
}

export function BalanceRowsSkeleton() {
  return (
    <div className="rounded-3xl bg-navy-950 p-5 pt-6 sm:p-7">
      <Skeleton className="h-3 w-24 bg-white/10!" />
      <Skeleton className="mt-3 h-11 w-44 bg-white/10!" />
      <div className="mt-6 grid grid-cols-2 gap-2">
        <Skeleton className="h-11 rounded-full bg-white/10!" />
        <Skeleton className="h-11 rounded-full bg-white/10!" />
      </div>
      <Skeleton className="mt-5 h-16 w-full rounded-2xl bg-white/10!" />
      <div className="mt-2 grid grid-cols-2 gap-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 w-full rounded-2xl bg-white/10!" />
        ))}
      </div>
    </div>
  );
}
