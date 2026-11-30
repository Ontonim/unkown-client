import { countryName, daysUntil, toDeal, toLiveSnapshot } from "@/lib/api/mappers";
import { makeLiveResponse, makeOpportunityDetail, makeOpportunitySummary } from "@/test/factories";

const NOW = Date.parse("2026-01-01T00:00:00.000Z");

describe("countryName", () => {
  it("turns a code into an English name", () => {
    expect(countryName("bd")).toBe("Bangladesh");
  });

  it("returns the code itself when it is not a region", () => {
    expect(countryName("not-a-code")).toBe("not-a-code");
  });
});

describe("daysUntil", () => {
  it("rounds part days up", () => {
    expect(daysUntil("2026-01-02T01:00:00.000Z", NOW)).toBe(2);
  });

  it("never goes below zero", () => {
    expect(daysUntil("2025-12-25T00:00:00.000Z", NOW)).toBe(0);
  });
});

describe("toDeal", () => {
  it("converts cents and codes into the shape the UI uses", () => {
    expect(toDeal(makeOpportunitySummary(), NOW)).toMatchObject({
      slug: "northwind-agritech",
      sector: "Agriculture",
      location: "Nairobi, Kenya",
      instrument: "Revenue-sharing note",
      targetRaise: 1_000_000,
      raised: 250_000,
      minInvestment: 500,
      projectedReturn: "12–16%",
      term: "36 months",
      daysLeft: 10,
      risk: "Moderate",
    });
  });

  it("uses the summary as the overview and empty lists for a listing", () => {
    const deal = toDeal(makeOpportunitySummary(), NOW);
    expect(deal.overview).toBe(deal.summary);
    expect(deal).toMatchObject({ founded: 0, employees: 0, highlights: [], risks: [], useOfFunds: [], financials: [] });
  });

  it("keeps the detail fields for a detail page", () => {
    expect(toDeal(makeOpportunityDetail(), NOW)).toMatchObject({
      founded: 2018,
      employees: 85,
      overview: "Longer description.",
      highlights: ["Profitable since 2022"],
      risks: ["Currency risk"],
    });
  });
});

describe("toLiveSnapshot", () => {
  it("converts cents to dollars and dates to epoch ms", () => {
    expect(toLiveSnapshot(makeLiveResponse())).toMatchObject({
      sample: false,
      updatedAt: Date.parse("2026-01-01T12:00:00.000Z"),
      committedToday: 12_345,
      investorsToday: 9,
      series: [100, 250],
    });
  });

  it("writes commitment events as a sentence and keeps the newest three", () => {
    const opportunity = { slug: "n", name: "Northwind" };
    const snap = toLiveSnapshot(
      makeLiveResponse({
        events: [
          { id: "1", type: "commitment", at: "2026-01-01T11:59:00.000Z", investorCity: "Dhaka", amountCents: 50_000, opportunity },
          { id: "2", type: "commitment", at: "2026-01-01T11:58:00.000Z", amountCents: 100_000, opportunity },
          { id: "3", type: "milestone", at: "2026-01-01T11:57:00.000Z", text: "Northwind passed 90%", opportunity },
          { id: "4", type: "update", at: "2026-01-01T11:56:00.000Z", opportunity },
        ],
      }),
    );
    expect(snap.events.map((e) => e.text)).toEqual([
      "An investor in Dhaka committed $500 to Northwind",
      "An investor committed $1,000 to Northwind",
      "Northwind passed 90%",
    ]);
  });

  it("falls back to the opportunity name for an event without text", () => {
    const snap = toLiveSnapshot(
      makeLiveResponse({
        events: [{ id: "1", type: "update", at: "2026-01-01T11:00:00.000Z", opportunity: { slug: "n", name: "Northwind" } }],
      }),
    );
    expect(snap.events[0].text).toBe("Northwind");
  });
});
