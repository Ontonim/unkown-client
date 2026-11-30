import { currency } from "@/data/site";
import { formatCents } from "@/lib/utils/format";
import type { CryptoTransfer, TransactionFilter, TransactionStatus, TransactionType, WalletTransaction } from "@/types/wallet";

/** How the wallet names things (docs/investor-app-plan.md, section 8, Words). */

const typeLabels: Record<TransactionType, string> = {
  deposit: "Deposit",
  withdrawal: "Withdrawal",
  invest: "Investment",
  invest_cancel: "Investment cancelled",
  payout: "Payout",
  transaction_fee: "Transaction fee",
  withdrawal_fee: "Withdrawal fee",
  network_fee: "Network fee",
  other: "Other",
};

export const transactionLabel = (type: TransactionType) => typeLabels[type];

/** "Processing" for a withdrawal on its way, "Pending" for the rest. */
export function statusLabel(tx: Pick<WalletTransaction, "type" | "status">): string {
  const labels: Record<TransactionStatus, string> = {
    pending: tx.type === "withdrawal" ? "Processing" : "Pending",
    completed: "Completed",
    failed: "Failed",
    reversed: "Reversed",
  };
  return labels[tx.status];
}

/** History filters. "All" shows fees too. */
export const TRANSACTION_FILTERS: Array<{ id: TransactionFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "deposit", label: "Deposits" },
  { id: "withdrawal", label: "Withdrawals" },
  { id: "invest", label: "Investments" },
  { id: "payout", label: "Payouts" },
];

export const isTransactionFilter = (v: unknown): v is TransactionFilter =>
  TRANSACTION_FILTERS.some((f) => f.id === v);

/** "+$1,000.00" or "−$1,000.00": money in and out always carry a sign, never colour alone. */
export function signedCents(cents: number, currencyCode: string) {
  const amount = formatCents(Math.abs(cents), currencyCode);
  if (cents > 0) return `+${amount}`;
  if (cents < 0) return `−${amount}`;
  return amount;
}

/** "12 of 20 confirmations", or "Waiting for the blockchain" when the provider doesn't count them. */
export function confirmationsText(crypto: Pick<CryptoTransfer, "confirmations" | "confirmationsRequired">) {
  const { confirmations, confirmationsRequired } = crypto;
  if (confirmations === null || confirmationsRequired === null) return "Waiting for the blockchain";
  return `${Math.min(confirmations, confirmationsRequired)} of ${confirmationsRequired} confirmations`;
}

const time = (date: Date, locale: string) =>
  new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(date).replace(/\s?AM$/, " am").replace(/\s?PM$/, " pm");

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/**
 * A moment the investor waits for, in their time zone: "3:17 pm today",
 * "3:17 pm tomorrow", or "3:17 pm, 14 Dec".
 */
export function formatWhen(iso: string, now = new Date(), locale = currency.locale): string {
  const date = new Date(iso);
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (dayKey(date) === dayKey(now)) return `${time(date, locale)} today`;
  if (dayKey(date) === dayKey(tomorrow)) return `${time(date, locale)} tomorrow`;
  const sameYear = date.getFullYear() === now.getFullYear();
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) }).format(date);
  return `${time(date, locale)}, ${day}`;
}

/** "28 Nov, 3:17 pm": when a transaction happened. */
export function formatStamp(iso: string, now = new Date(), locale = currency.locale): string {
  const date = new Date(iso);
  const sameYear = date.getFullYear() === now.getFullYear();
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) }).format(date);
  return `${day}, ${time(date, locale)}`;
}
