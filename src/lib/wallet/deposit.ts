import { isSlug } from "@/lib/browse/query";
import { MAX_AMOUNT_CENTS } from "@/lib/wallet/amount";
import { isAsset, isNetwork } from "@/lib/wallet/crypto";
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
  /**
   * The coin and network the investor picked. Set when their address is on
   * screen, so the browser's Back returns to the choice instead of leaving.
   */
  asset?: CryptoAsset;
  network?: CryptoNetwork;
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** `?need=35000&product=tea-co` → what the Deposit screen was opened for. Bad values are dropped. */
export function parseDepositQuery(params: Record<string, string | string[] | undefined>): DepositQuery {
  const need = Number(one(params.need));
  const product = one(params.product);
  const asset = one(params.asset);
  const network = one(params.network);
  return {
    ...(Number.isSafeInteger(need) && need > 0 && need <= MAX_AMOUNT_CENTS ? { needCents: need } : {}),
    ...(isSlug(product) ? { product } : {}),
    ...(isAsset(asset) && isNetwork(network) ? { asset, network } : {}),
  };
}

/** The link Invest uses for "Deposit the difference". */
export function depositHref(query: DepositQuery = {}): string {
  const params = new URLSearchParams();
  if (query.needCents) params.set("need", String(query.needCents));
  if (query.product) params.set("product", query.product);
  if (query.asset && query.network) {
    params.set("asset", query.asset);
    params.set("network", query.network);
  }
  const search = params.toString();
  return search ? `${DEPOSIT_PATH}?${search}` : DEPOSIT_PATH;
}

/**
 * Where the Deposit screen starts: the coin (the first open one, or the one
 * in the URL) and a network only when the investor picked it before (the
 * URL). The network is never picked for them: sending on the wrong one can
 * lose the coins, so it is a choice they make. Null when every deposit is paused.
 */
export function depositStart(
  options: DepositOption[],
  picked: { asset?: CryptoAsset; network?: CryptoNetwork } = {},
): { asset: CryptoAsset; network: CryptoNetwork | null } | null {
  const open = options.filter((o) => o.depositsOpen);
  if (open.length === 0) return null;
  const again = open.find((o) => o.asset === picked.asset && o.network === picked.network);
  if (again) return { asset: again.asset, network: again.network };
  const asset = open.some((o) => o.asset === picked.asset) ? picked.asset! : open[0].asset;
  return { asset, network: null };
}

/** The smallest deposit when every open network for the coin has the same one, so it is said once. */
export function sharedMinimum(options: DepositOption[], asset: CryptoAsset): number | null {
  const mins = [...new Set(options.filter((o) => o.asset === asset && o.depositsOpen).map((o) => o.minDepositCents))];
  return mins.length === 1 ? mins[0] : null;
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

/** "482U1j3A62" → "482U 1j3A 62": easier to read out to the admin. */
export const formatRefCode = (code: string) => code.replace(/(.{4})(?=.)/g, "$1 ");

/**
 * This browser's own secret for one deposit: 32 random bytes as 64 hex. Only
 * its SHA-256 goes with the amount; the secret itself goes with Submit, so a
 * TXID can only be submitted from the browser that started the deposit.
 */
export function newDepositSecret(): string {
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/* Deposit token (37a) and the browser's secret: kept in this tab, so a reload can still Submit. Never in localStorage: they end with the tab. */

const tokenKey = (id: string) => `deposit-token:${id}`;
const secretKey = (id: string) => `deposit-secret:${id}`;

export function saveDepositToken(id: string, token: string, secret?: string) {
  try {
    window.sessionStorage.setItem(tokenKey(id), token);
    if (secret) window.sessionStorage.setItem(secretKey(id), secret);
  } catch {
    // Private mode or storage off: Submit still works until a reload
  }
}

export function readDepositSecret(id: string): string | null {
  try {
    return window.sessionStorage.getItem(secretKey(id));
  } catch {
    return null;
  }
}

export function readDepositToken(id: string): string | null {
  try {
    return window.sessionStorage.getItem(tokenKey(id));
  } catch {
    return null;
  }
}

export function forgetDepositToken(id: string) {
  try {
    window.sessionStorage.removeItem(tokenKey(id));
    window.sessionStorage.removeItem(secretKey(id));
  } catch {
    // nothing to clear
  }
}
