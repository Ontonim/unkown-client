import { fetchLive, fetchOpportunities, fetchOpportunity, fetchPlatform, fetchStats } from "@/lib/api/public-data";
import { isApiConfigured } from "@/lib/api/config";
import { deals as sampleDeals } from "@/data/deals";
import { brand, stats as sampleStats } from "@/data/site";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeLiveResponse, makeOpportunityDetail, makeOpportunitySummary } from "@/test/factories";
import type { OpportunityList } from "@/types/opportunity";
import type { PlatformResponse, StatsResponse } from "@/types/platform";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));
jest.mock("next/cache", () => ({ cacheLife: jest.fn(), cacheTag: jest.fn() }));

const list = (over: Partial<OpportunityList> = {}): OpportunityList => ({
  summary: { openCount: 2, targetTotalCents: 200_000_000, raisedTotalCents: 50_000_000, investorCount: 240 },
  data: [makeOpportunitySummary()],
  nextCursor: null,
  ...over,
});

describe("without an API (sample content)", () => {
  useApiMock();
  beforeEach(() => jest.mocked(isApiConfigured).mockReturnValue(false));

  it("lists the sample deals with their totals", async () => {
    const res = await fetchOpportunities();
    expect(res.sample).toBe(true);
    expect(res.deals).toBe(sampleDeals);
    expect(res.summary.openCount).toBe(sampleDeals.length);
    expect(res.summary.raised).toBe(sampleDeals.reduce((s, d) => s + d.raised, 0));
  });

  it("finds a sample deal by slug, or null", async () => {
    await expect(fetchOpportunity(sampleDeals[0].slug)).resolves.toBe(sampleDeals[0]);
    await expect(fetchOpportunity("no-such-deal")).resolves.toBeNull();
  });

  it("returns the sample stats, no live data, and the site's platform details", async () => {
    await expect(fetchStats()).resolves.toMatchObject({ sample: true, bar: sampleStats });
    await expect(fetchLive()).resolves.toBeNull();
    await expect(fetchPlatform()).resolves.toMatchObject({ sample: true, legalName: brand.legalName });
  });

  it("never calls the API", async () => {
    await Promise.all([fetchOpportunities(), fetchStats(), fetchLive(), fetchPlatform()]);
    expect(apiMock.callCount()).toBe(0);
  });
});

describe("with an API", () => {
  useApiMock();
  beforeEach(() => jest.mocked(isApiConfigured).mockReturnValue(true));

  it("reads without cookies or headers, which 'use cache' can't see", async () => {
    apiMock.succeedsWith(list());
    await fetchOpportunities();
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/opportunities?status=open&sort=closing&limit=50",
      requireAuth: false,
      forwardClientIp: false,
    });
  });

  it("follows the cursor and converts the totals from cents", async () => {
    apiMock.respondsInSequence(
      { data: list({ nextCursor: "c2" }) },
      { data: list({ data: [makeOpportunitySummary({ slug: "second" })], nextCursor: null }) },
    );
    const res = await fetchOpportunities();
    expect(apiMock.callCount()).toBe(2);
    expect(apiMock.lastCall().endpoint).toContain("cursor=c2");
    expect(res.sample).toBe(false);
    expect(res.deals.map((d) => d.slug)).toEqual(["northwind-agritech", "second"]);
    expect(res.summary).toEqual({ openCount: 2, target: 2_000_000, raised: 500_000, investors: 240 });
  });

  it("stops after 10 pages", async () => {
    apiMock.succeedsWith(list({ nextCursor: "again" }));
    await fetchOpportunities();
    expect(apiMock.callCount()).toBe(10);
  });

  it("throws on a failed read rather than showing sample numbers", async () => {
    apiMock.failsWith({ code: "server_error" }, 500);
    await expect(fetchOpportunities()).rejects.toThrow("server_error");
  });

  it("reads one listing, null on 404, and throws on other errors", async () => {
    apiMock.succeedsWith(makeOpportunityDetail());
    await expect(fetchOpportunity("northwind-agritech")).resolves.toMatchObject({ slug: "northwind-agritech", founded: 2018 });
    expect(apiMock.lastCall().endpoint).toBe("/opportunities/northwind-agritech");

    apiMock.failsWith({ code: "not_found" }, 404);
    await expect(fetchOpportunity("gone")).resolves.toBeNull();

    apiMock.failsWith({ code: "server_error" }, 500);
    await expect(fetchOpportunity("broken")).rejects.toThrow("server_error");
  });

  it("builds the stats bar and company figures from GET /stats", async () => {
    const stats: StatsResponse = {
      asOf: "2026-01-01T00:00:00.000Z",
      raisedTotalCents: 4_860_000_000,
      companiesFunded: 31,
      verifiedInvestors: 5_200,
      countries: 7,
      medianDaysOpen: 19,
      diligence: {
        periodMonths: 12,
        funnel: [
          { stage: "document_verification", title: "Documents", count: 200, duration: "3 days" },
          { stage: "business_kyb", title: "KYB", count: 120, duration: "5 days" },
          { stage: "financial_review", title: "Financials", count: 60, duration: "2 weeks" },
          { stage: "legal_governance", title: "Legal", count: 30, duration: "1 week" },
          { stage: "investment_committee", title: "Committee", count: 10, duration: "1 day" },
        ],
        declineReasons: [{ reason: "Weak financials", percent: 40 }],
      },
    };
    apiMock.succeedsWith(stats);
    const res = await fetchStats();
    expect(res.sample).toBe(false);
    expect(res.bar.map((b) => b.value)).toEqual([48.6, 31, 5_200, 5]);
    expect(res.diligenceStages[0]).toMatchObject({ title: "Documents", count: 200 });
    expect(res.declineReasons).toEqual([{ reason: "Weak financials", share: 40 }]);
    expect(res.company).toEqual([
      ["$48.6M", expect.any(String)],
      ["31", expect.any(String)],
      ["7", expect.any(String)],
      ["19 days", expect.any(String)],
    ]);
  });

  it("converts GET /live into the panel's snapshot", async () => {
    apiMock.succeedsWith(makeLiveResponse());
    await expect(fetchLive()).resolves.toMatchObject({ sample: false, committedToday: 12_345 });
    expect(apiMock.lastCall().endpoint).toBe("/live");
  });

  it("returns GET /platform marked as real", async () => {
    const platform = { legalName: "Vestora Capital Ltd." } as PlatformResponse;
    apiMock.succeedsWith(platform);
    await expect(fetchPlatform()).resolves.toEqual({ ...platform, sample: false });
  });
});
