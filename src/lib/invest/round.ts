import { currency } from "@/data/site";
import { APP_TIME_ZONE } from "@/lib/utils/time";
import type { ProductSummary, RoundInfo, RoundSlotRange } from "@/types/browse";
import type { Investment } from "@/types/investment";

/**
 * Funding rounds (docs/backend-docs/06-invest.md, "Funding rounds"). A round
 * raises money for one project in a fixed window. Low risk pays a fixed
 * percent on a set day; High risk runs a slot of 4 to 24 hours from the moment
 * of investing, and its result is only shown once the slot ends. Pure, so it
 * can be tested.
 */

/** The slot lengths a company can open, in hours. */
export const ROUND_SLOTS = [4, 8, 12, 16, 24] as const;

/** How long a round investment can be cancelled for, in minutes. */
export const ROUND_CANCEL_MINUTES = 5;

/** The lowest result a round can have: everything is lost. */
export const ROUND_RATE_MIN = -100;

export const isRoundSlot = (v: unknown): v is number => (ROUND_SLOTS as readonly unknown[]).includes(v);

/** Whether a product raises money as a funding round. */
export const isRound = (p: Pick<ProductSummary, "funding">): p is Pick<ProductSummary, "funding"> & { funding: RoundInfo } => p.funding !== null;

/** "4 hours", "1 hour". */
export const slotText = (hours: number) => `${hours} ${hours === 1 ? "hour" : "hours"}`;

/** "6.5%", "+5%", "−20%". With `signed`, a plus or minus sign comes first. */
export function percentText(percent: number, signed = false): string {
  const n = Math.round(percent * 100) / 100;
  const body = `${Math.abs(n)}%`;
  if (!signed || n === 0) return n < 0 ? `−${body}` : body;
  return n > 0 ? `+${body}` : `−${body}`;
}

/**
 * The profit (or loss, below zero) on an amount at a percent, in cents, as
 * the API works it out: the percent in basis points, cut toward zero, and
 * everything lost at −100%.
 */
export function roundProfitCents(amountCents: number, percent: number): number {
  if (percent <= ROUND_RATE_MIN) return -amountCents;
  return Math.trunc((amountCents * Math.round(percent * 100)) / 10_000);
}

/** What comes back for an amount at a percent: the amount plus the profit. No fee is taken. */
export const roundPayoutCents = (amountCents: number, percent: number) => amountCents + roundProfitCents(amountCents, percent);

/** The company's own money, what it is raising, and both together: "$20,000 + $30,000 = $50,000". */
export function roundTotals(info: RoundInfo, targetCents: number): { ownCents: number; raisingCents: number; totalCents: number } {
  const ownCents = info.ownContributionCents ?? 0;
  return { ownCents, raisingCents: targetCents, totalCents: ownCents + targetCents };
}

export type RoundPhase = {
  key: "raise" | "send" | "work" | "payout";
  label: string;
  /** The date the phase starts or ends on, as an ISO string; null when not set. */
  at: string | null;
  state: "done" | "now" | "next";
};

/**
 * The steps of a Low risk round, in order, and where it is now: raising
 * money, sending it to the company, the work, and the payout day. High risk
 * has only raising (its slots pay out on their own).
 */
export function roundPhases(info: RoundInfo, campaign: Pick<ProductSummary["campaign"], "startsAt" | "endsAt" | "status">, now: number): RoundPhase[] {
  const t = (iso: string | null) => (iso ? new Date(iso).getTime() : null);
  const raiseEnds = t(campaign.endsAt) ?? 0;
  const raising = now < raiseEnds && campaign.status === "live";
  if (info.plan === "high_risk") {
    return [{ key: "raise", label: "Open for slots", at: campaign.endsAt, state: raising ? "now" : "done" }];
  }
  const payoutAt = t(info.payoutAt);
  const workEnds = t(info.workEndsAt);
  const paid = payoutAt !== null && now >= payoutAt;
  const sent = info.releasedAt !== null;
  const working = sent && !paid && (workEnds === null || now < workEnds);
  const state = (done: boolean, current: boolean): RoundPhase["state"] => (done ? "done" : current ? "now" : "next");
  return [
    { key: "raise", label: "Raising money", at: campaign.endsAt, state: state(!raising, raising) },
    { key: "send", label: "Money sent to the company", at: info.releasedAt, state: state(sent, !raising && !sent) },
    { key: "work", label: "The company does the work", at: info.workEndsAt, state: state(sent && !working, working) },
    { key: "payout", label: "Paid out to investors", at: info.payoutAt, state: state(paid, sent && !working && !paid) },
  ];
}

/** A Low risk round's range: "7%–10%". The exact percent stays hidden until payout. */
export const rangeText = (r: { minPercent: number; maxPercent: number }) =>
  r.minPercent === r.maxPercent ? percentText(r.minPercent) : `${percentText(r.minPercent)}–${percentText(r.maxPercent)}`;

/** "1.5x": a multiple of the money put in; 1x is the money back. */
export const xText = (x: number) => `${Math.round(x * 100) / 100}x`;

/** A High risk slot's estimate in x: "0.5x–1.5x". */
export const slotRangeText = (s: Pick<RoundSlotRange, "minX" | "maxX">) => (s.minX === s.maxX ? xText(s.minX) : `${xText(s.minX)}–${xText(s.maxX)}`);

export type PayoutRange = { minCents: number; maxCents: number };

/** What could come back for an amount in a Low risk range: the amount at the low and the high percent. */
export const rangePayout = (amountCents: number, r: { minPercent: number; maxPercent: number }): PayoutRange => ({
  minCents: roundPayoutCents(amountCents, r.minPercent),
  maxCents: roundPayoutCents(amountCents, r.maxPercent),
});

/** What could come back for an amount in a High risk slot: $100 at 0.5x–1.5x is $50–$150. */
export const slotPayout = (amountCents: number, s: Pick<RoundSlotRange, "minX" | "maxX">): PayoutRange => ({
  minCents: Math.trunc(amountCents * s.minX),
  maxCents: Math.trunc(amountCents * s.maxX),
});

/** "$1,070–$1,100", or one amount when both ends match. */
export const payoutRangeText = (r: PayoutRange, format: (cents: number) => string) =>
  r.minCents === r.maxCents ? format(r.minCents) : `${format(r.minCents)}–${format(r.maxCents)}`;

/** A slot's estimate, if the company set one. */
export const slotRange = (info: RoundInfo, hours: number | null) => (hours === null ? undefined : info.slots.find((s) => s.slotHours === hours));

/** The one line a product card shows for a round: "7%–10% return" or "Slots: 4h, 8h · 0x–3x". */
export function roundCardText(info: RoundInfo): string {
  if (info.plan === "low_risk") return info.returnRange ? `${rangeText(info.returnRange)} return` : "Return range";
  if (!info.slotHours.length) return "Slots";
  const slots = `Slots: ${info.slotHours.map((h) => `${h}h`).join(", ")}`;
  if (!info.slots.length) return slots;
  const lo = Math.min(...info.slots.map((s) => s.minX));
  const hi = Math.max(...info.slots.map((s) => s.maxX));
  return `${slots} · ${slotRangeText({ minX: lo, maxX: hi })}`;
}

/**
 * The shorter line for a compact card, in plain words: "7%–10% return" for
 * Low risk, "4 to 24 hours" for High risk (its slots, without the multiples).
 */
export function roundShortText(info: RoundInfo): string {
  if (info.plan === "low_risk") return roundCardText(info);
  if (!info.slotHours.length) return "Hours";
  const lo = Math.min(...info.slotHours);
  const hi = Math.max(...info.slotHours);
  return lo === hi ? `${hi} hours` : `${lo} to ${hi} hours`;
}

/** The example on the product page: "$1,000 → $1,070–$1,100". */
export function roundExample(range: { minPercent: number; maxPercent: number }, format: (cents: number) => string, amountCents = 100_000): string {
  return `${format(amountCents)} → ${payoutRangeText(rangePayout(amountCents, range), format)}`;
}

/**
 * A round investment's result as the investor may see it: known (Low risk
 * from the start, High risk once the slot has ended) or still hidden.
 */
export function roundResult(
  investment: Pick<Investment, "amountCents" | "round">,
): { known: true; percent: number; payoutCents: number } | { known: false; at: string } | null {
  const round = investment.round;
  if (!round) return null;
  if (round.returnPercent === null) return { known: false, at: round.resultAt };
  return { known: true, percent: round.returnPercent, payoutCents: roundPayoutCents(investment.amountCents, round.returnPercent) };
}

/** A round date as it is shown, in Bangladesh time: "31 Dec 2026". */
export const roundDate = (iso: string, locale = currency.locale) =>
  new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: APP_TIME_ZONE }).format(new Date(iso));
