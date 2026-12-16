import { countryName } from "@/lib/api/mappers";
import { APP_TIME_ZONE } from "@/lib/utils/time";
import { currency } from "@/data/site";
import type { Candle, ProductDetail, ProductSummary, UnitValueRange, UnitValueSeries } from "@/types/browse";
import type { Plan } from "@/types/investment";

/** How a product or company is described on screen. Pure, so it can be tested. */

/** "food_and_drink" → "Food and drink". */
export function categoryLabel(id: string): string {
  const words = id.replace(/[_-]+/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1).toLowerCase() : "Other";
}

/** "Bangladesh, United Kingdom", or "Bangladesh and 2 more" when there are more than `max`. */
export function countriesText(codes: string[], max = 2): string {
  const names = codes.map(countryName);
  if (names.length <= max) return names.join(", ");
  return `${names.slice(0, Math.max(1, max)).join(", ")} and ${names.length - Math.max(1, max)} more`;
}

/** Share of the target cap already raised, 0 to 100, whole number. */
export function fundedPercent(campaign: ProductSummary["campaign"]): number {
  if (campaign.targetCapCents <= 0) return 0;
  return Math.max(0, Math.min(100, Math.floor((campaign.poolCents / campaign.targetCapCents) * 100)));
}

/** "4.2%", and a true minus sign for a loss ("−0.5%"), which reads more clearly than a hyphen. */
const pct = (n: number) => {
  const abs = Math.abs(n);
  return `${n < 0 ? "−" : ""}${Number.isInteger(abs) ? abs : abs.toFixed(1)}%`;
};

/** The campaign has reached its cap: no space to invest until investments pay out. */
export const isFullyFunded = (campaign: ProductSummary["campaign"]) =>
  campaign.targetCapCents > 0 && campaign.poolCents >= campaign.targetCapCents;

/** "4.2% to 7.5%", or "About 6%" when both ends match. Null when there is no estimate. */
export function estimateText(estimate: ProductSummary["estimate"]): string | null {
  if (!estimate) return null;
  if (estimate.minPercent === estimate.maxPercent) return `About ${pct(estimate.minPercent)}`;
  return `${pct(estimate.minPercent)} to ${pct(estimate.maxPercent)}`;
}

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** "6 days left", "5h 12m left", "12m left", "Closed"; `urgent` under 24 hours. */
export function timeLeft(endsAt: string, now: number, seconds = false): { text: string; urgent: boolean; closed: boolean } {
  const ms = Date.parse(endsAt) - now;
  if (ms <= 0) return { text: "Closed", urgent: false, closed: true };
  if (ms >= 2 * DAY) return { text: `${Math.floor(ms / DAY)} days left`, urgent: false, closed: false };
  if (ms >= DAY) return { text: "1 day left", urgent: false, closed: false };
  const h = Math.floor(ms / HOUR);
  const m = Math.floor((ms % HOUR) / MIN);
  if (seconds) {
    // The last day as a running clock: "4h 07m 32s left".
    const s = Math.floor((ms % MIN) / 1000);
    const two = (n: number) => String(n).padStart(2, "0");
    return { text: h > 0 ? `${h}h ${two(m)}m ${two(s)}s left` : `${m}m ${two(s)}s left`, urgent: true, closed: false };
  }
  return { text: h > 0 ? `${h}h ${m}m left` : `${Math.max(1, m)}m left`, urgent: true, closed: false };
}

/**
 * "Returns in 14h 20m", "Returns in 3 days", "Returning now" for an investment's payout time.
 * Low risk money unlocks rather than returns: "Unlocks in 14 days", "Unlocking now".
 */
export function returnsIn(maturesAt: string, now: number, plan: Plan = "high_risk"): string {
  const [verb, now_] = plan === "low_risk" ? ["Unlocks", "Unlocking now"] : ["Returns", "Returning now"];
  const ms = Date.parse(maturesAt) - now;
  if (ms <= 0) return now_;
  return `${verb} in ${payoutDuration(ms)}`;
}

/**
 * How long until a payout, the one format used everywhere it is shown:
 * "3 days" from two days out, "1d 4h" on the day before, "14h 20m", then "10m".
 */
export function payoutDuration(ms: number): string {
  const left = Math.max(0, ms);
  if (left >= 2 * DAY) return `${Math.floor(left / DAY)} days`;
  if (left >= DAY) return `1d ${Math.floor((left - DAY) / HOUR)}h`;
  const h = Math.floor(left / HOUR);
  const m = Math.floor((left % HOUR) / MIN);
  return h > 0 ? `${h}h ${m}m` : `${Math.max(1, m)}m`;
}

/** "Opens in 2d 4h", "Opens in 3h 07m 12s", "Opening now": the countdown on a "coming soon" product. */
export function opensIn(startsAt: string, now: number): string {
  const ms = Date.parse(startsAt) - now;
  if (ms <= 0) return "Opening now";
  const d = Math.floor(ms / DAY);
  const h = Math.floor((ms % DAY) / HOUR);
  const m = Math.floor((ms % HOUR) / MIN);
  const s = Math.floor((ms % MIN) / 1000);
  const two = (n: number) => String(n).padStart(2, "0");
  if (d > 0) return `Opens in ${d}d ${h}h`;
  return `Opens in ${h > 0 ? `${h}h ` : ""}${two(m)}m ${two(s)}s`;
}

/** Whether the Invest button is offered: a live campaign with space left. */
export function isOpenToInvest(product: Pick<ProductDetail, "campaign" | "limits">): boolean {
  return product.campaign.status === "live" && product.limits.spaceLeftCents > 0;
}

/** Why a product can't take money right now, in plain words; null when it can. */
export function closedReason(product: Pick<ProductDetail, "campaign" | "limits">): string | null {
  switch (product.campaign.status) {
    case "scheduled":
      return "Opens for investment soon.";
    case "fully_funded":
      return "Fully funded. Space opens again when investments pay out.";
    case "closed":
    case "completed":
      return "Funding closed. The round is in progress.";
    default:
      return product.limits.spaceLeftCents > 0 ? null : "Fully funded. Space opens again when investments pay out.";
  }
}

/** "482 KB", "1.2 MB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** First letters of the first two words, for a company without a logo. */
export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("") || "?";

/** The product page's tabs, in order. A link may open one with `?tab=` (a company update opens Updates). */
export const PRODUCT_TAB_IDS = ["overview", "sales", "profit", "risks", "documents", "updates", "questions"] as const;
export type ProductTabId = (typeof PRODUCT_TAB_IDS)[number];
export const isProductTab = (v: unknown): v is ProductTabId => PRODUCT_TAB_IDS.some((id) => id === v);

/**
 * The tabs this product has. Risks sit inside About, so they are read with the
 * description. A funding round pays its range, not a share of sales, so it has
 * no Sales or "How profit is made".
 */
export function productTabs(product: { funding: unknown }): Array<{ id: ProductTabId; label: string }> {
  return [
    { id: "overview", label: "About" },
    ...(product.funding
      ? []
      : [
          { id: "sales" as const, label: "Sales" },
          { id: "profit" as const, label: "How profit is made" },
        ]),
    { id: "documents", label: "Documents" },
    { id: "updates", label: "Updates" },
    { id: "questions", label: "Q and A" },
  ];
}

/** A link's `?tab=` that this product doesn't have (an old Risks link, Sales on a round) opens About. */
export const startTab = (tabs: Array<{ id: ProductTabId }>, wanted: ProductTabId) => (tabs.some((t) => t.id === wanted) ? wanted : "overview");

const RANGE_WORDS: Record<UnitValueRange, string> = {
  "1D": "over the last day",
  "7D": "over the last 7 days",
  "1M": "over the last month",
  "6M": "over the last 6 months",
  ALL: "since it started",
};

/**
 * The unit value chart in one sentence, for screen readers (plan section 8):
 * "Unit value up 2.10% over the last 7 days, from 120.00 to 122.52."
 */
export function unitValueSummary(candles: Candle[], range: UnitValueRange): string {
  const first = candles.at(0);
  const last = candles.at(-1);
  if (!first || !last) return "No unit value history yet.";
  const span = `from ${first.o.toFixed(2)} to ${last.c.toFixed(2)}`;
  if (first.o === 0 || last.c === first.o) return `Unit value unchanged ${RANGE_WORDS[range]}, ${span}.`;
  const pctChange = ((last.c - first.o) / first.o) * 100;
  return `Unit value ${pctChange > 0 ? "up" : "down"} ${Math.abs(pctChange).toFixed(2)}% ${RANGE_WORDS[range]}, ${span}.`;
}

/** A candle's time for the screen-reader table: an hourly one in Bangladesh time, a daily one as its UTC sales day. */
export function candleTime(iso: string, interval: UnitValueSeries["interval"], locale = currency.locale): string {
  const options: Intl.DateTimeFormatOptions =
    interval === "1h"
      ? { day: "numeric", month: "short", hour: "numeric", timeZone: APP_TIME_ZONE }
      : { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" };
  return new Intl.DateTimeFormat(locale, options).format(new Date(iso));
}
