import Link from "next/link";
import type { ReactNode } from "react";
import { investmentHref } from "@/lib/portfolio/portfolio";
import { formatCents } from "@/lib/utils/format";
import { coinOn, shortAddress } from "@/lib/wallet/crypto";
import { confirmationsText, formatStamp, signedCents, transactionLabel } from "@/lib/wallet/format";
import type { WalletTransaction } from "@/types/wallet";
import { CopyButton, Icon } from "@/components/ui";
import { TransactionStatus } from "./TransactionRow";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <dt className="text-sm text-ink-500">{label}</dt>
      <dd className="min-w-0 text-sm font-medium text-ink-900 sm:text-right">{children}</dd>
    </div>
  );
}

/** A long value (address, hash) on one line, with its own Copy button. */
function CopyRow({ label, value, copyLabel }: { label: string; value: string; copyLabel: string }) {
  return (
    <Row label={label}>
      <span className="flex items-center gap-3 sm:justify-end">
        <span className="tabular min-w-0 break-all" title={value}>
          {shortAddress(value)}
        </span>
        <CopyButton value={value} label={copyLabel} className="h-11 shrink-0 px-3 text-[13px]" />
      </span>
    </Row>
  );
}

/**
 * Everything about one wallet movement: where it went, the fee, and for
 * crypto the address, hash and a link to the block explorer. Used in the
 * History sheet and on the transaction's own page (opened from a notification).
 */
export function TransactionDetail({ tx }: { tx: WalletTransaction }) {
  const money = (cents: number) => formatCents(cents, tx.currency);
  const c = tx.crypto;

  return (
    <div>
      <p className="text-sm text-ink-500">{transactionLabel(tx.type)}</p>
      <p className="tabular mt-1 text-3xl font-semibold tracking-[-0.02em] text-ink-900">{signedCents(tx.amountCents, tx.currency)}</p>
      <div className="mt-2">
        <TransactionStatus tx={tx} always />
      </div>

      {tx.status === "failed" && tx.type === "withdrawal" && (
        <p className="mt-4 rounded-xl bg-sand-50 px-4 py-3 text-sm text-ink-700">
          This withdrawal didn&apos;t go through. The money is back in your Available balance.
        </p>
      )}
      {tx.status === "pending" && tx.type === "deposit" && c && (
        <p className="mt-4 rounded-xl bg-sand-50 px-4 py-3 text-sm text-ink-700" aria-live="polite">
          {confirmationsText(c)}. We add it to your Available balance once the blockchain confirms it.
        </p>
      )}

      <dl className="mt-4 divide-y divide-sand-200 border-y border-sand-200">
        {tx.feeCents > 0 && <Row label="Fee">{money(tx.feeCents)}</Row>}
        {c && <Row label="Coin">{coinOn(c.asset, c.network)}</Row>}
        {c && <CopyRow label={tx.type === "deposit" ? "Sent to our address" : "Sent to your address"} value={c.address} copyLabel="Copy" />}
        {c?.txHash && <CopyRow label="Transaction hash" value={c.txHash} copyLabel="Copy" />}
        <Row label="Reference">
          <span className="tabular">{tx.reference}</span>
        </Row>
        <Row label="Started">{formatStamp(tx.createdAt)}</Row>
        {tx.completedAt && <Row label={tx.status === "failed" ? "Ended" : "Completed"}>{formatStamp(tx.completedAt)}</Row>}
      </dl>

      {c?.explorerUrl && (
        <a
          href={c.explorerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex h-11 items-center gap-2 rounded-full border border-ink-900/20 px-5 text-sm font-semibold text-ink-900 hover:border-ink-900"
        >
          View on blockchain
          <Icon name="arrowRight" className="size-4 -rotate-45" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      )}

      {/* An investment, payout or cancel belongs to an investment: open it, so this page isn't a dead end. */}
      {tx.investmentId && (
        <Link
          href={investmentHref(tx.investmentId)}
          className="mt-4 flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-sand-200 px-4 py-3 text-sm font-semibold text-ink-900 transition-colors hover:border-navy-300 hover:bg-navy-50/60"
        >
          <span className="flex items-center gap-3">
            <Icon name="chart" className="size-5 text-navy-700" />
            View the investment
          </span>
          <Icon name="chevronRight" className="size-4 text-navy-500" />
        </Link>
      )}
    </div>
  );
}
