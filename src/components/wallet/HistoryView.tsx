"use client";

import { useHistory } from "@/hooks/wallet/useWalletScreens";
import { TRANSACTION_FILTERS } from "@/lib/wallet/format";
import type { Page } from "@/types/browse";
import type { TransactionFilter, WalletTransaction } from "@/types/wallet";
import { ButtonLink, EmptyState, FormError, Sheet } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { TransactionDetail } from "./TransactionDetail";
import { TransactionRow } from "./TransactionRow";

const emptyCopy: Record<TransactionFilter, string> = {
  all: "Money you add, invest, get back and withdraw shows here.",
  deposit: "Coins you send to your deposit address show here.",
  withdrawal: "Money you send to your own wallet shows here.",
  invest: "Money you put into products shows here.",
  payout: "Money products pay back to you shows here.",
};

/**
 * Wallet history (flow F6 and F9): filter chips, the list, Show more, and a
 * sheet that explains each movement. The filter lives in the URL, so Back
 * and a shared link keep it.
 */
export function HistoryView({ filter, initial }: { filter: TransactionFilter; initial: Page<WalletTransaction> }) {
  const { items, cursor, error, pending, more, showFilter, open, openTransaction, close } = useHistory(filter, initial);

  return (
    <div className="space-y-4">
      <div role="group" aria-label="Show" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {TRANSACTION_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={f.id === filter}
            onClick={() => showFilter(f.id)}
            className={cn(
              "inline-flex h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
              f.id === filter ? "border-pine-900 bg-pine-900 text-white" : "border-ink-900/15 text-ink-900 hover:border-ink-900/40",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon="wallet"
          title="Nothing here yet"
          action={
            filter === "all" || filter === "deposit" ? (
              <ButtonLink href="/app/wallet/deposit">Deposit</ButtonLink>
            ) : (
              <ButtonLink href="/app/wallet/history" variant="secondary">
                Show everything
              </ButtonLink>
            )
          }
        >
          {emptyCopy[filter]}
        </EmptyState>
      ) : (
        <ul className="divide-y divide-sand-200 border-y border-sand-200">
          {items.map((tx) => (
            <TransactionRow key={tx.id} tx={tx} onOpen={() => openTransaction(tx)} />
          ))}
        </ul>
      )}

      {error && <FormError>{error}</FormError>}
      {cursor && (
        <button
          type="button"
          onClick={more}
          disabled={pending}
          className="h-11 w-full rounded-full border border-ink-900/20 text-sm font-semibold text-ink-900 hover:border-ink-900 disabled:opacity-70"
        >
          {pending ? "Loading…" : "Show more"}
        </button>
      )}

      <Sheet open={open !== null} onClose={close} title="Transaction">
        {open && <TransactionDetail tx={open} />}
      </Sheet>
    </div>
  );
}
