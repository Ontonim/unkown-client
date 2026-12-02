import Link from "next/link";
import type { ReactNode } from "react";
import { confirmationsText, formatStamp, signedCents, statusLabel, transactionLabel } from "@/lib/wallet/format";
import type { TransactionType, WalletTransaction } from "@/types/wallet";
import { Icon, type IconName } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

const icons: Record<TransactionType, IconName> = {
  deposit: "coins",
  withdrawal: "wallet",
  invest: "chart",
  invest_cancel: "refresh",
  payout: "chart",
  transaction_fee: "document",
  withdrawal_fee: "document",
  network_fee: "document",
  other: "layers",
};

/** Money in is lime, investing is pine, money out and fees stay neutral. */
const iconTone: Record<TransactionType, string> = {
  deposit: "bg-lime-200 text-lime-700",
  payout: "bg-lime-200 text-lime-700",
  invest_cancel: "bg-lime-200 text-lime-700",
  invest: "bg-pine-50 text-pine-700",
  withdrawal: "bg-pine-900 text-lime-400",
  transaction_fee: "bg-sand-100 text-ink-500",
  withdrawal_fee: "bg-sand-100 text-ink-500",
  network_fee: "bg-sand-100 text-ink-500",
  other: "bg-sand-100 text-ink-500",
};

const statusTone = {
  pending: "bg-caution-50 text-caution-700",
  completed: "bg-success-50 text-success-700",
  failed: "bg-danger-50 text-danger-700",
  reversed: "bg-sand-100 text-ink-700",
};

/** "Pending", "Processing" or "Failed", in words and colour. Completed rows show no badge. */
export function TransactionStatus({ tx, always = false }: { tx: WalletTransaction; always?: boolean }) {
  if (tx.status === "completed" && !always) return null;
  return (
    <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold", statusTone[tx.status])}>
      {statusLabel(tx)}
    </span>
  );
}

/** The second line: when, and for a deposit on its way, how far the blockchain has got. */
function subline(tx: WalletTransaction) {
  const when = formatStamp(tx.createdAt);
  if (tx.status === "pending" && tx.type === "deposit" && tx.crypto) return `${when} · ${confirmationsText(tx.crypto)}`;
  if (tx.crypto) return `${when} · ${tx.crypto.asset}`;
  return when;
}

/**
 * One line of wallet history. It opens the transaction: a link on server
 * screens (Recent activity), a button that opens a sheet in History.
 */
export function TransactionRow({ tx, href, onOpen }: { tx: WalletTransaction; href?: string; onOpen?: () => void }) {
  // Fees are part of another movement (a withdrawal, a payout): a quieter, shorter line,
  // so a withdrawal and its network fee don't read as two equal events.
  const fee = tx.type.endsWith("_fee");
  const body: ReactNode = (
    <>
      {fee ? (
        <span aria-hidden="true" className="flex w-10 shrink-0 justify-center text-ink-400">
          <Icon name="document" className="size-4" />
        </span>
      ) : (
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", iconTone[tx.type])}>
          <Icon name={icons[tx.type]} className="size-5" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className={cn("block truncate", fee ? "text-sm text-ink-700" : "text-[15px] font-medium text-ink-900")}>{transactionLabel(tx.type)}</span>
        {/* Times render in the server's zone first and the viewer's after hydration. */}
        <span className="mt-0.5 block truncate text-xs text-ink-500" suppressHydrationWarning>
          {subline(tx)}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <span
          className={cn(
            "tabular font-semibold",
            fee ? "text-sm text-ink-500" : "text-[15px]",
            !fee && (tx.amountCents > 0 ? "text-success-700" : "text-ink-900"),
            tx.status === "failed" && "text-ink-400 line-through",
          )}
        >
          {signedCents(tx.amountCents, tx.currency)}
        </span>
        <TransactionStatus tx={tx} />
      </span>
    </>
  );
  const rowClass = cn("flex w-full items-center gap-3 text-left transition-colors hover:bg-pine-50/60", fee ? "min-h-12 py-2" : "min-h-16 py-3");

  return (
    <li>
      {href ? (
        <Link href={href} className={rowClass}>
          {body}
        </Link>
      ) : (
        <button type="button" onClick={onOpen} className={rowClass}>
          {body}
        </button>
      )}
    </li>
  );
}

export const transactionHref = (id: string) => `/app/wallet/history/${encodeURIComponent(id)}`;
