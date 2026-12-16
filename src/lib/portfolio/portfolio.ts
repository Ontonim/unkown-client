import type { Investment, InvestmentEvent, InvestmentEventType, InvestmentFilter } from "@/types/investment";

/**
 * Portfolio rules that don't need React (flow F8 in docs/investor-app-plan.md):
 * the tabs, where an investment is in its life, and the words for its result.
 */

export const INVESTMENT_FILTERS: Array<{ id: InvestmentFilter; label: string }> = [
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

export const isInvestmentFilter = (v: unknown): v is InvestmentFilter => INVESTMENT_FILTERS.some((f) => f.id === v);

/** The Portfolio tab's address. Active is the default, so it has no query. */
export const portfolioPath = (filter: InvestmentFilter) => (filter === "active" ? "/app/portfolio" : `/app/portfolio?status=${filter}`);

/** The investment page's address. */
export const investmentHref = (id: string) => `/app/portfolio/${encodeURIComponent(id)}`;

/** Ids go in page addresses and API paths: letters, numbers, `_` and `-`, up to 64. */
export const isInvestmentId = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(v);

/** After this long, "Calculating" says it is taking longer than usual. */
export const STILL_CALCULATING_AFTER_MS = 2 * 60 * 60 * 1000;

/**
 * Where an investment is, by the viewer's clock:
 * - `counting`: active, the countdown is running.
 * - `calculating`: the countdown has ended (or the API says so) and the result isn't in yet.
 * - `still_calculating`: the same, more than 2 hours after it ended.
 * - `paid_out`: the result is in. A payout without its figures reads as calculating, never as paid.
 * - `cancelled`.
 */
export type InvestmentPhase = "counting" | "calculating" | "still_calculating" | "paid_out" | "cancelled";

export function investmentPhase(inv: Pick<Investment, "status" | "maturesAt" | "result">, now: number): InvestmentPhase {
  if (inv.status === "cancelled") return "cancelled";
  if (inv.status === "paid_out" && inv.result) return "paid_out";
  const endsAt = Date.parse(inv.maturesAt);
  if (inv.status === "active" && now < endsAt) return "counting";
  return now - endsAt >= STILL_CALCULATING_AFTER_MS ? "still_calculating" : "calculating";
}

/**
 * The phase before the viewer's clock is known (the server render): the
 * server's status decides, so the first paint matches what the API said.
 */
export const serverPhase = (inv: Pick<Investment, "status" | "maturesAt" | "result">): InvestmentPhase =>
  inv.status === "active" ? "counting" : investmentPhase(inv, Date.parse(inv.maturesAt));

/** How long the money is in: "24 hours" (High risk), "15 days" (Low risk). */
export function termText(inv: Pick<Investment, "plan" | "lockDays"> & { round?: Investment["round"] }): string {
  if (inv.round) return inv.round.slotHours ? `${inv.round.slotHours} ${inv.round.slotHours === 1 ? "hour" : "hours"}` : "Funding round";
  return inv.plan === "high_risk" ? "24 hours" : `${inv.lockDays} ${inv.lockDays === 1 ? "day" : "days"}`;
}

/** What the countdown leads to: "Unlocks in", "Returns in", and for a funding round "Paid out in" or "Result in". */
export function countdownLabel(inv: Pick<Investment, "plan" | "round">): string {
  const low = inv.plan === "low_risk";
  if (inv.round) return low ? "Paid out in" : "Result in";
  return low ? "Unlocks in" : "Returns in";
}

const unitValue = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 });

/** A unit value as the product page shows it: "121.38", "0.0412". */
export const formatUnitValue = (v: number) => unitValue.format(v);

/** The two calculating messages from flow F8. */
export const calculatingText = (phase: "calculating" | "still_calculating") =>
  phase === "calculating"
    ? "Calculating your return. This usually takes a few minutes."
    : "Still calculating. Your money is safe and we're on it.";

/**
 * Profit or loss in words, never by colour alone: "Profit $20.00",
 * "Loss $15.00", or "No profit or loss".
 */
export function profitText(cents: number, format: (cents: number) => string): string {
  if (cents > 0) return `Profit ${format(cents)}`;
  if (cents < 0) return `Loss ${format(-cents)}`;
  return "No profit or loss";
}

/** The fee line on a payout: "Fee $0.10", or "No fee" (always so on a loss). */
export const feeText = (cents: number, format: (cents: number) => string) => (cents > 0 ? `Fee ${format(cents)}` : "No fee");

/** Change in unit value since the start, to two decimals: "+1.15%", "−0.40%", "0.00%". */
export function unitChangeText(start: number, now: number): string {
  if (!(start > 0)) return "";
  const pct = ((now - start) / start) * 100;
  const text = Math.abs(pct).toFixed(2);
  if (text === "0.00") return "0.00%";
  return pct > 0 ? `+${text}%` : `−${text}%`;
}

/* ----------------------------------------------------------------------------
 * Timeline
 * ------------------------------------------------------------------------- */

export type TimelineStep = { key: string; label: string; at: string; upcoming: boolean };

function eventLabel(type: InvestmentEventType, low: boolean): string {
  switch (type) {
    case "invested":
      return "Invested";
    case "started":
      return "Started";
    case "calculating":
      return "Calculating the return";
    case "paid_out":
      return low ? "Unlocked and paid out" : "Paid out";
    case "renewed":
      return "Renewed";
    case "cancelled":
      return "Cancelled, money back in your wallet";
  }
}

/**
 * The investment page's timeline: what has happened, oldest first, then, while
 * the countdown runs, the moment it returns or unlocks, marked as upcoming.
 */
export function timelineSteps(events: InvestmentEvent[], inv: Pick<Investment, "plan" | "maturesAt">, phase: InvestmentPhase): TimelineStep[] {
  const low = inv.plan === "low_risk";
  const done = [...events]
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    .map((e, i) => ({ key: `${e.type}-${i}`, label: eventLabel(e.type, low), at: e.at, upcoming: false }));
  if (phase === "counting") done.push({ key: "matures", label: low ? "Unlocks" : "Returns", at: inv.maturesAt, upcoming: true });
  return done;
}

/**
 * When the investment page asks the server again, by the server's status:
 * just after the countdown ends, then every 30 seconds until the result is
 * in. Null when nothing will change by itself (paid out, cancelled), or the
 * end is too far off for a browser timer.
 */
export const RECHECK_EVERY_MS = 30_000;
const MAX_TIMER_MS = 2_147_483_647;

export function recheckPlan(inv: Pick<Investment, "status" | "maturesAt">, now: number): { firstMs: number; everyMs: number } | null {
  if (inv.status !== "active" && inv.status !== "calculating") return null;
  const wait = Date.parse(inv.maturesAt) - now + 2_000;
  if (inv.status === "calculating" || wait <= 0) return { firstMs: RECHECK_EVERY_MS, everyMs: RECHECK_EVERY_MS };
  return wait > MAX_TIMER_MS ? null : { firstMs: wait, everyMs: RECHECK_EVERY_MS };
}
