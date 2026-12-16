import { currency } from "@/data/site";
import { APP_TIME_ZONE, zoneDayKey, zoneYear } from "@/lib/utils/time";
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

/** Which filter a movement belongs under. A fee goes with what it was taken from; a cancelled investment stays with investments. */
const filterOf: Record<TransactionType, Exclude<TransactionFilter, "all"> | null> = {
  deposit: "deposit",
  withdrawal: "withdrawal",
  withdrawal_fee: "withdrawal",
  network_fee: "withdrawal",
  invest: "invest",
  invest_cancel: "invest",
  payout: "payout",
  transaction_fee: "payout",
  other: null,
};

/** True when the movement shows under the filter, as History's filters show it. */
export const matchesFilter = (tx: Pick<WalletTransaction, "type">, filter: TransactionFilter) => filter === "all" || filterOf[tx.type] === filter;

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
  new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone: APP_TIME_ZONE }).format(date).replace(/\s?AM$/, " am").replace(/\s?PM$/, " pm");

const dayKey = zoneDayKey;

/** "14 Dec", with the year when it isn't this year in Bangladesh. */
const shortDay = (date: Date, now: Date, locale: string) =>
  new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", ...(zoneYear(date) === zoneYear(now) ? {} : { year: "numeric" }), timeZone: APP_TIME_ZONE }).format(date);

/**
 * A moment the investor waits for, in Bangladesh time: "3:17 pm today",
 * "3:17 pm tomorrow", or "3:17 pm, 14 Dec".
 */
export function formatWhen(iso: string, now = new Date(), locale = currency.locale): string {
  const date = new Date(iso);
  const tomorrow = new Date(now.getTime() + 86_400_000);
  if (dayKey(date) === dayKey(now)) return `${time(date, locale)} today`;
  if (dayKey(date) === dayKey(tomorrow)) return `${time(date, locale)} tomorrow`;
  return `${time(date, locale)}, ${shortDay(date, now, locale)}`;
}

/** "28 Nov, 3:17 pm": when a transaction happened. */
export function formatStamp(iso: string, now = new Date(), locale = currency.locale): string {
  const date = new Date(iso);
  return `${shortDay(date, now, locale)}, ${time(date, locale)}`;
}
