import { isSlug } from "@/lib/browse/query";
import type { SignedInDevice, Statement } from "@/types/account";

/** Account settings rules that don't need React (docs/investor-app-plan.md, Account). */

/** "November 2026" for a month, "2026, whole year" for a year. A period the app can't read is shown as sent. */
export function statementLabel(s: Pick<Statement, "period" | "kind">, locale = "en-GB"): string {
  if (s.kind === "yearly") return /^\d{4}$/.test(s.period) ? `${s.period}, whole year` : s.period;
  const m = /^(\d{4})-(\d{2})$/.exec(s.period);
  if (!m) return s.period;
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 1));
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}

/** Within the last 5 minutes counts as "Active now". */
export const ACTIVE_NOW_MS = 5 * 60 * 1000;

export const isActiveNow = (d: Pick<SignedInDevice, "lastActiveAt" | "current">, now: number) =>
  d.current || now - Date.parse(d.lastActiveAt) < ACTIVE_NOW_MS;

/** The investor's own devices first: this one, then the most recently active. */
export function sortDevices(devices: SignedInDevice[]): SignedInDevice[] {
  return [...devices].sort((a, b) => Number(b.current) - Number(a.current) || Date.parse(b.lastActiveAt) - Date.parse(a.lastActiveAt));
}

/* ----------------------------------------------------------------------------
 * The way back after the identity check (flow F2): "Started from Invest →
 * after approval, a notification links straight back to that product".
 * ------------------------------------------------------------------------- */

export const KYC_RETURN_KEY = "vestora.kyc.product";

/** A product slug that is safe to remember and send back. */
export const isReturnSlug = isSlug;

/** The identity check, remembering the product the investor wanted. */
export const identityPathFor = (slug: string) => `/app/account/identity?product=${encodeURIComponent(slug)}`;

/** The remembered product, read when the identity check is sent; null when there is none. */
export function readKycProduct(): string | null {
  try {
    const slug = localStorage.getItem(KYC_RETURN_KEY);
    return isReturnSlug(slug) ? slug : null;
  } catch {
    return null;
  }
}

export function forgetKycProduct() {
  try {
    localStorage.removeItem(KYC_RETURN_KEY);
  } catch {
    // Nothing to forget.
  }
}
