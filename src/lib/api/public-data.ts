import { cacheLife, cacheTag } from "next/cache";
import { deals as sampleDeals, getDeal as getSampleDeal } from "@/data/deals";
import type { Deal } from "@/types/opportunity";
import { brand, companyStats as sampleCompanyStats, currency, declineReasons as sampleDeclineReasons, diligenceStages as sampleStages, platformFeePercent, stats as sampleStats, trustFacts } from "@/data/site";
import type { LiveSnapshot, LiveResponse } from "@/types/live";
import { universalApi, type ApiResult } from "@/actions/universal-api";
import { isApiConfigured } from "@/lib/api/config";
import { toDeal, toLiveSnapshot } from "@/lib/api/mappers";
import type { OpportunityDetail, OpportunityList, OpportunitySummary } from "@/types/opportunity";
import type { PlatformResponse, StatsResponse } from "@/types/platform";

/**
 * Public, cacheable reads for the landing pages. Server-only.
 * With API_BASE_URL set, each reads the API and caches the result for the
 * lifetime in its `cacheLife`. Without it, each returns the sample content.
 * A failed API call throws, so a broken backend shows an error instead of
 * silently showing sample numbers as if they were real.
 */

class ApiReadError extends Error {
  constructor(path: string, code: string) {
    super(`Vestora API ${path} failed: ${code}`);
    this.name = "ApiReadError";
  }
}

/** A public GET. Request cookies and headers can't be read inside "use cache", so neither is sent. */
const publicGet = <T>(endpoint: string): Promise<ApiResult<T>> =>
  universalApi<T>({ endpoint, requireAuth: false, forwardClientIp: false });

async function read<T>(path: string): Promise<T> {
  const res = await publicGet<T>(path);
  if (!res.ok) throw new ApiReadError(path, res.error.code);
  return res.data;
}

/* ----------------------------------------------------------------------------
 * Opportunities
 * ------------------------------------------------------------------------- */

export type OpportunitiesData = {
  sample: boolean;
  deals: Deal[];
  summary: { openCount: number; target: number; raised: number; investors: number };
};

export async function fetchOpportunities(): Promise<OpportunitiesData> {
  "use cache";
  cacheLife("minutes");
  cacheTag("opportunities");

  if (!isApiConfigured()) {
    return {
      sample: true,
      deals: sampleDeals,
      summary: {
        openCount: sampleDeals.length,
        target: sampleDeals.reduce((s, d) => s + d.targetRaise, 0),
        raised: sampleDeals.reduce((s, d) => s + d.raised, 0),
        investors: sampleDeals.reduce((s, d) => s + d.investors, 0),
      },
    };
  }

  // Follow the cursor so every open round is listed (at most 10 pages of 50).
  const items: OpportunitySummary[] = [];
  let cursor: string | null = null;
  let first: OpportunityList | null = null;
  for (let page = 0; page < 10; page++) {
    const qs: string = new URLSearchParams({ status: "open", sort: "closing", limit: "50", ...(cursor ? { cursor } : {}) }).toString();
    const list: OpportunityList = await read<OpportunityList>(`/opportunities?${qs}`);
    first ??= list;
    items.push(...list.data);
    cursor = list.nextCursor;
    if (!cursor) break;
  }

  const now = Date.now();
  return {
    sample: false,
    deals: items.map((o) => toDeal(o, now)),
    summary: {
      openCount: first?.summary.openCount ?? items.length,
      target: (first?.summary.targetTotalCents ?? 0) / 100,
      raised: (first?.summary.raisedTotalCents ?? 0) / 100,
      investors: first?.summary.investorCount ?? 0,
    },
  };
}

/** One listing for its detail page, or null when it does not exist. */
export async function fetchOpportunity(slug: string): Promise<Deal | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("opportunities", `opportunity:${slug}`);

  if (!isApiConfigured()) return getSampleDeal(slug) ?? null;

  const res = await publicGet<OpportunityDetail>(`/opportunities/${encodeURIComponent(slug)}`);
  if (!res.ok) {
    if (res.status === 404) return null;
    throw new ApiReadError(`/opportunities/${slug}`, res.error.code);
  }
  return toDeal(res.data);
}

/* ----------------------------------------------------------------------------
 * Platform statistics
 * ------------------------------------------------------------------------- */

export type PlatformStats = {
  sample: boolean;
  /** Four headline figures for the stats bar. */
  bar: typeof sampleStats;
  /** The five review stages: copy from the site, counts and durations from the API. */
  diligenceStages: typeof sampleStages;
  declineReasons: typeof sampleDeclineReasons;
  /** Four figures for the company page: [value, label]. */
  company: typeof sampleCompanyStats;
};

const stageOrder = [
  "document_verification",
  "business_kyb",
  "financial_review",
  "legal_governance",
  "investment_committee",
];

export async function fetchStats(): Promise<PlatformStats> {
  "use cache";
  cacheLife("hours");
  cacheTag("stats");

  if (!isApiConfigured()) {
    return {
      sample: true,
      bar: sampleStats,
      diligenceStages: sampleStages,
      declineReasons: sampleDeclineReasons,
      company: sampleCompanyStats,
    };
  }

  const s = await read<StatsResponse>("/stats");
  const funnel = s.diligence.funnel;
  const stages = sampleStages.map((stage, i) => {
    const api = funnel.find((f) => f.stage === stageOrder.at(i)) ?? funnel.at(i);
    return api ? { ...stage, title: api.title, count: api.count, duration: api.duration } : stage;
  });
  const passRate = stages[0].count ? Math.round((stages[stages.length - 1].count / stages[0].count) * 100) : 0;
  const raisedM = s.raisedTotalCents / 100 / 1_000_000;

  return {
    sample: false,
    bar: [
      { value: Math.round(raisedM * 10) / 10, prefix: "$", suffix: "M", decimals: 1, label: sampleStats[0].label },
      { value: s.companiesFunded, suffix: "", decimals: 0, label: sampleStats[1].label },
      { value: s.verifiedInvestors, suffix: "+", decimals: 0, label: sampleStats[2].label },
      { value: passRate, suffix: "%", decimals: 0, label: sampleStats[3].label },
    ],
    diligenceStages: stages,
    declineReasons: s.diligence.declineReasons.map((r) => ({ reason: r.reason, share: r.percent })),
    company: [
      [`$${raisedM.toFixed(1)}M`, sampleCompanyStats[0][1]],
      [String(s.companiesFunded), sampleCompanyStats[1][1]],
      [String(s.countries), sampleCompanyStats[2][1]],
      [`${s.medianDaysOpen} days`, sampleCompanyStats[3][1]],
    ],
  };
}

/* ----------------------------------------------------------------------------
 * Live activity and platform settings
 * ------------------------------------------------------------------------- */

/** Live panel data, or null when no backend is configured (the panel then runs its labelled simulation). */
export async function fetchLive(): Promise<LiveSnapshot | null> {
  "use cache";
  cacheLife("seconds");
  cacheTag("live");

  if (!isApiConfigured()) return null;
  return toLiveSnapshot(await read<LiveResponse>("/live"));
}

export async function fetchPlatform(): Promise<PlatformResponse & { sample: boolean }> {
  "use cache";
  cacheLife("days");
  cacheTag("platform");

  if (!isApiConfigured()) {
    return {
      sample: true,
      feePercentOfProfit: platformFeePercent,
      currency: currency.code,
      legalName: brand.legalName,
      regulator: brand.regulator,
      licenceNumber: brand.licence,
      escrowBank: trustFacts[1].value,
      auditor: trustFacts[2].value,
      supportEmail: brand.supportEmail,
      supportHours: brand.hours,
    };
  }
  return { ...(await read<PlatformResponse>("/platform")), sample: false };
}
