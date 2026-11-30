import { isSlug } from "@/lib/browse/query";
import { MAX_AMOUNT_CENTS } from "@/lib/wallet/amount";
import type { CryptoAsset, CryptoNetwork, DepositOption, WalletTransaction } from "@/types/wallet";

/** Deposit (flow F6 in docs/investor-app-plan.md). */

export const DEPOSIT_PATH = "/app/wallet/deposit";

/** After this long with nothing seen, the screen says what to check. */
export const NOTHING_ARRIVED_AFTER_MS = 30 * 60 * 1000;

export type DepositQuery = {
  /** From Invest: how much more the investor needs, in cents. */
  needCents?: number;
  /** From Invest: the product to go back to once the money arrives. */
  product?: string;
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** `?need=35000&product=tea-co` → what the Deposit screen was opened for. Bad values are dropped. */
export function parseDepositQuery(params: Record<string, string | string[] | undefined>): DepositQuery {
  const need = Number(one(params.need));
  const product = one(params.product);
  return {
    ...(Number.isSafeInteger(need) && need > 0 && need <= MAX_AMOUNT_CENTS ? { needCents: need } : {}),
    ...(isSlug(product) ? { product } : {}),
  };
}

/** The link Invest uses for "Deposit the difference". */
export function depositHref(query: DepositQuery = {}): string {
  const params = new URLSearchParams();
  if (query.needCents) params.set("need", String(query.needCents));
  if (query.product) params.set("product", query.product);
  const search = params.toString();
  return search ? `${DEPOSIT_PATH}?${search}` : DEPOSIT_PATH;
}

/** The first open choice: the coin and network the screen starts on. Null when every deposit is paused. */
export function firstOpen(options: DepositOption[]): { asset: CryptoAsset; network: CryptoNetwork } | null {
  const open = options.find((o) => o.depositsOpen);
  return open ? { asset: open.asset, network: open.network } : null;
}

/**
 * What the Deposit screen has seen since it opened: deposits on their way,
 * and deposits that arrived. Older deposits are left out, so a deposit from
 * last week never reads as "just received".
 */
export function depositUpdates(latest: WalletTransaction[], sinceIso: string) {
  const since = Date.parse(sinceIso);
  const deposits = latest.filter((tx) => tx.type === "deposit");
  return {
    onTheWay: deposits.filter((tx) => tx.status === "pending"),
    received: deposits.filter((tx) => tx.status === "completed" && Date.parse(tx.completedAt ?? tx.createdAt) >= since),
  };
}
