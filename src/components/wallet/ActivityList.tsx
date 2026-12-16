"use client";

import Link from "next/link";
import { useChoice } from "@/hooks/ui/useUi";
import { matchesFilter, TRANSACTION_FILTERS } from "@/lib/wallet/format";
import type { TransactionFilter, WalletTransaction } from "@/types/wallet";
import { cn } from "@/lib/utils/cn";
import { TransactionRow, transactionHref } from "./TransactionRow";

const PHONE_ROWS = 5;
const DESKTOP_ROWS = 8;

const emptyWords: Record<TransactionFilter, string> = {
  all: "movements",
  deposit: "deposits",
  withdrawal: "withdrawals",
  invest: "investments",
  payout: "payouts",
};

/**
 * Recent activity's list with one row of filters (All, Deposits, Withdrawals,
 * Investments, Payouts) over the newest movements already loaded. Five rows on
 * phones, eight on desktop; History has every one.
 */
export function ActivityList({ rows, names }: { rows: WalletTransaction[]; names: Record<string, string> }) {
  const { value: filter, choose } = useChoice<TransactionFilter>("all");
  const shown = rows.filter((t) => matchesFilter(t, filter)).slice(0, DESKTOP_ROWS);

  return (
    <div className="mt-2 space-y-3">
      <div role="group" aria-label="Show" className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
        <div className="flex gap-1 rounded-full bg-sand-100 p-1">
          {TRANSACTION_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={f.id === filter}
              onClick={() => choose(f.id)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-[13px] font-semibold whitespace-nowrap transition-colors",
                f.id === filter ? "bg-white text-ink-900 shadow-sm" : "text-ink-500 hover:text-ink-900",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-xl bg-sand-50 px-4 py-3 text-sm text-ink-700">
          No {emptyWords[filter]} lately.{" "}
          <Link href={`/app/wallet/history?type=${filter}`} className="font-semibold text-navy-700 underline-offset-4 hover:underline">
            Look in History
          </Link>
        </p>
      ) : (
        <ul className="divide-y divide-sand-200 border-y border-sand-200">
          {shown.map((tx, i) => (
            <TransactionRow
              key={tx.id}
              tx={tx}
              href={transactionHref(tx.id)}
              productName={tx.investmentId ? names[tx.investmentId] : undefined}
              className={i >= PHONE_ROWS ? "hidden lg:block" : undefined}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
