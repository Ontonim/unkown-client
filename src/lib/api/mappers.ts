import type { Deal, Risk, ApiInstrument, OpportunityDetail, OpportunitySummary } from "@/types/opportunity";
import type { LiveSnapshot, LiveResponse } from "@/types/live";

/**
 * Turns API responses into the shapes the UI components were built with
 * (`Deal`, `LiveSnapshot`), so components don't change when the backend arrives.
 */

const cents = (c: number) => c / 100;

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
export const countryName = (code: string) => {
  try {
    return regionNames.of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
};

const instrumentLabels: Record<ApiInstrument, string> = {
  revenue_share_note: "Revenue-sharing note",
  equity: "Equity",
  asset_backed_note: "Asset-backed note",
  project_bond: "Project bond",
  convertible_note: "Convertible note",
  profit_share: "Profit share",
};

const DAY_MS = 86_400_000;
export const daysUntil = (iso: string, now = Date.now()) => Math.max(0, Math.ceil((Date.parse(iso) - now) / DAY_MS));

export function toDeal(o: OpportunitySummary | OpportunityDetail, now = Date.now()): Deal {
  const detail = "overview" in o ? o : null;
  return {
    slug: o.slug,
    name: o.name,
    initials: o.initials,
    sector: titleCase(o.sector),
    location: `${o.city}, ${countryName(o.country)}`,
    founded: detail?.founded ?? 0,
    employees: detail?.employees ?? 0,
    summary: o.summary,
    overview: detail?.overview ?? o.summary,
    instrument: instrumentLabels[o.instrument] ?? o.instrument,
    targetRaise: cents(o.targetRaiseCents),
    raised: cents(o.raisedCents),
    investors: o.investorCount,
    minInvestment: cents(o.minInvestmentCents),
    projectedReturn: `${o.projectedReturn.minPercent}–${o.projectedReturn.maxPercent}%`,
    term: `${o.termMonths} months`,
    daysLeft: daysUntil(o.closesAt, now),
    closesAt: o.closesAt,
    risk: titleCase(o.risk) as Risk,
    highlights: detail?.highlights ?? [],
    risks: detail?.risks ?? [],
    useOfFunds: detail?.useOfFunds ?? [],
    financials: detail?.financials ?? [],
  };
}

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export function toLiveSnapshot(r: LiveResponse): LiveSnapshot {
  return {
    sample: false,
    updatedAt: Date.parse(r.updatedAt),
    committedToday: cents(r.committedTodayCents),
    investorsToday: r.investorsToday,
    series: r.flow.pointsCents.map(cents),
    nextClosing: r.nextClosing,
    events: r.events.slice(0, 3).map((e) => ({
      id: e.id,
      at: Date.parse(e.at),
      text:
        e.type === "commitment" && e.amountCents != null
          ? `An investor${e.investorCity ? ` in ${e.investorCity}` : ""} committed ${money.format(cents(e.amountCents))} to ${e.opportunity.name}`
          : (e.text ?? e.opportunity.name),
    })),
  };
}
