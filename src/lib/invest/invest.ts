import type { ProductDetail } from "@/types/browse";
import type { Plan } from "@/types/investment";

/** Invest (flows F4, F5 and F7 in docs/investor-app-plan.md). Pure, so it can be tested. */

export const investPath = (slug: string) => `/app/products/${encodeURIComponent(slug)}/invest`;

/** Low risk locks the money for 7 or 15 days; High risk always runs 24 hours (lockDays 1). */
export const LOW_RISK_LOCKS = [7, 15] as const;
export const HIGH_RISK_LOCK = 1;

export const isPlan = (v: unknown): v is Plan => v === "high_risk" || v === "low_risk";

/** Whether `days` is a lock the plan allows. */
export function isLockFor(plan: Plan, days: unknown): days is number {
  return plan === "high_risk" ? days === HIGH_RISK_LOCK : (LOW_RISK_LOCKS as readonly unknown[]).includes(days);
}

/** The lock sent to the API for a plan: 1 for High risk, the chosen 7 or 15 for Low risk. */
export const lockFor = (plan: Plan, lowRiskLock: number) => (plan === "high_risk" ? HIGH_RISK_LOCK : lowRiskLock);

/** The plan the screen starts on: High risk when the product offers it (shown first), else the only one. */
export function firstPlan(plans: Plan[]): Plan | null {
  if (plans.includes("high_risk")) return "high_risk";
  return plans.includes("low_risk") ? "low_risk" : null;
}

/** The most this investor can put in now: the product's maximum, or the space left if that is smaller. */
export const maxInvestCents = (limits: ProductDetail["limits"]) => Math.max(0, Math.min(limits.maxInvestmentCents, limits.spaceLeftCents));

/** Why an amount can't be invested, or null when it can. */
export function checkInvestAmount(
  cents: number | null,
  limits: ProductDetail["limits"],
  format: (cents: number) => string,
): string | null {
  if (cents === null) return "Enter an amount, for example 250.00";
  if (cents < limits.minInvestmentCents) return `The smallest investment is ${format(limits.minInvestmentCents)}`;
  if (cents > limits.spaceLeftCents && limits.spaceLeftCents < limits.maxInvestmentCents) {
    return `Only ${format(limits.spaceLeftCents)} of space is left`;
  }
  if (cents > limits.maxInvestmentCents) return `The most you can invest in this product is ${format(limits.maxInvestmentCents)}`;
  return null;
}

/** How much more the investor must deposit to invest `cents`; 0 when the wallet covers it. */
export const shortfallCents = (cents: number, availableCents: number) => Math.max(0, cents - Math.max(0, availableCents));

/** Signed change from the amount put in: "+$31.00" or "−$15.00"; "$0.00" when it comes back the same. */
export function changeText(backCents: number, inCents: number, format: (cents: number) => string): string {
  const diff = backCents - inCents;
  if (diff === 0) return format(0);
  return diff > 0 ? `+${format(diff)}` : `−${format(-diff)}`;
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * A countdown as it is shown: "3d 6h", "14h 20m", and to the second under an
 * hour: "12m 05s", "45s". "0s" once it has run out.
 */
export function durationText(ms: number): string {
  const left = Math.max(0, ms);
  if (left >= DAY) return `${Math.floor(left / DAY)}d ${Math.floor((left % DAY) / HOUR)}h`;
  if (left >= HOUR) return `${Math.floor(left / HOUR)}h ${Math.floor((left % HOUR) / MINUTE)}m`;
  const m = Math.floor(left / MINUTE);
  const s = Math.floor((left % MINUTE) / SECOND);
  return m > 0 ? `${m}m ${pad(s)}s` : `${s}s`;
}

/**
 * The same countdown in whole minutes, for screen readers: it changes once a
 * minute, so a polite live region doesn't read every second.
 */
export function durationSpoken(ms: number): string {
  const minutes = Math.ceil(Math.max(0, ms) / MINUTE);
  if (minutes >= 60 * 24) {
    const days = Math.floor(minutes / (60 * 24));
    const hours = Math.floor((minutes % (60 * 24)) / 60);
    return `${days} ${days === 1 ? "day" : "days"}${hours ? ` ${hours} ${hours === 1 ? "hour" : "hours"}` : ""}`;
  }
  if (minutes >= 60) {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return `${hours} ${hours === 1 ? "hour" : "hours"}${rest ? ` ${rest} ${rest === 1 ? "minute" : "minutes"}` : ""}`;
  }
  return minutes <= 1 ? "less than a minute" : `${minutes} minutes`;
}

/* ----------------------------------------------------------------------------
 * The draft kept while the investor goes to Deposit and back (flow F4: "returns here").
 * ------------------------------------------------------------------------- */

export type InvestDraft = { plan: Plan; lowRiskLock: number; amountText: string };

export const draftKey = (slug: string) => `unisonex.invest.${slug}`;

/** A stored draft, or null when it is missing, from another version, or tampered with. */
export function parseDraft(raw: string | null): InvestDraft | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<InvestDraft>;
    if (!isPlan(v.plan) || !isLockFor("low_risk", v.lowRiskLock)) return null;
    if (typeof v.amountText !== "string" || !/^[\d.,]{0,16}$/.test(v.amountText)) return null;
    return { plan: v.plan, lowRiskLock: v.lowRiskLock, amountText: v.amountText };
  } catch {
    return null;
  }
}

/**
 * What a product's estimate covers: it is for the shortest plan offered
 * (docs/backend-docs/01-shared-objects.md), High risk's 24 hours when there
 * is one, otherwise Low risk's 7 days. "in 24 hours", "in 7 days".
 */
export function estimatePeriod(plans: readonly Plan[]): string {
  return plans.includes("high_risk") ? "in 24 hours" : "in 7 days";
}
