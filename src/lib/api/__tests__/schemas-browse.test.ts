import { array, integer } from "@/lib/api/decode";
import {
  companyDetail,
  documentLink,
  homeFeed,
  productDetail,
  productList,
  productPage,
  productSummary,
  question,
  questionPage,
  salesSeries,
  unitValueSeries,
  updatePage,
} from "@/lib/api/schemas/browse";
import { investment } from "@/lib/api/schemas/investment";
import { makeCompanyDetail, makeInvestment, makeProductDetail, makeProductSummary } from "@/test/factories";

let log: jest.SpyInstance;
beforeEach(() => {
  log = jest.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => log.mockRestore());

describe("array onSkip", () => {
  it("reports each dropped item", () => {
    const skipped: string[] = [];
    const res = array(integer, { skipInvalid: true, onSkip: (f) => skipped.push(f.path) })([1, "x", 3]);
    expect(res).toEqual({ ok: true, value: [1, 3] });
    expect(skipped).toEqual(["$[1]"]);
  });
});

describe("productSummary", () => {
  it("accepts a full product", () => {
    expect(productSummary(makeProductSummary())).toEqual({ ok: true, value: makeProductSummary() });
  });

  it("leaves out a plan it doesn't know instead of failing", () => {
    const res = productSummary({ ...makeProductSummary(), plans: ["low_risk", "medium_risk"] });
    expect(res).toMatchObject({ ok: true, value: { plans: ["low_risk"] } });
  });

  it("reads an unknown campaign status as closed, so nothing invites investment by mistake", () => {
    const p = makeProductSummary();
    expect(productSummary({ ...p, campaign: { ...p.campaign, status: "paused" } })).toMatchObject({ ok: true, value: { campaign: { status: "closed" } } });
  });

  it("treats a missing watched flag as not saved, and accepts a null estimate", () => {
    const rest: Record<string, unknown> = { ...makeProductSummary({ estimate: null }) };
    delete rest.watched;
    expect(productSummary(rest)).toMatchObject({ ok: true, value: { watched: false, estimate: null } });
  });

  it("rejects money sent with decimals", () => {
    const p = makeProductSummary();
    expect(productSummary({ ...p, campaign: { ...p.campaign, poolCents: 32000.5 } })).toMatchObject({ ok: false, path: "$.campaign.poolCents" });
  });
});

describe("productDetail", () => {
  it("accepts a full product page, with metrics that may be null", () => {
    const d = makeProductDetail({ metrics: { ...makeProductDetail().metrics, stockInMarket: null, marginPercent: null } });
    expect(productDetail(d)).toEqual({ ok: true, value: d });
  });

  it("fails on the summary part first", () => {
    expect(productDetail({ ...makeProductDetail(), slug: 3 })).toMatchObject({ ok: false, path: "$.slug" });
  });

  it("fails on a missing detail field", () => {
    const rest: Record<string, unknown> = { ...makeProductDetail() };
    delete rest.limits;
    expect(productDetail(rest)).toMatchObject({ ok: false, path: "$.limits" });
  });
});

describe("lists", () => {
  it("drops one broken product and keeps the rest", () => {
    const res = productList({
      data: [makeProductSummary(), { slug: "broken" }],
      nextCursor: null,
      facets: { categories: [{ id: "food", label: "Food", count: 2 }], countries: [{ code: "BD", count: 2 }] },
    });
    expect(res).toMatchObject({ ok: true, value: { data: [makeProductSummary()] } });
    expect(log).toHaveBeenCalledWith(expect.stringContaining("[api contract] dropped product: $.data[1]"));
  });

  it("needs the facets on the Explore list but not on other product pages", () => {
    expect(productList({ data: [], nextCursor: null }).ok).toBe(false);
    expect(productPage({ data: [], nextCursor: "abc" })).toEqual({ ok: true, value: { data: [], nextCursor: "abc" } });
  });
});

describe("charts", () => {
  it("accepts candles and drops a broken one", () => {
    const res = unitValueSeries({
      range: "1M",
      interval: "1d",
      candles: [{ t: "2026-11-29T00:00:00Z", o: 1, h: 2, l: 0.5, c: 1.5 }, { t: "bad" }],
      updatedAt: "2026-11-29T15:00:00Z",
    });
    expect(res).toMatchObject({ ok: true, value: { candles: [{ c: 1.5 }] } });
  });

  it("accepts sales points, including a loss", () => {
    const res = salesSeries({
      range: "30D",
      currency: "USD",
      interval: "1d",
      points: [{ period: "2026-11-28", unitsSold: 3, revenueCents: 1500, profitCents: -200, paidToInvestorsCents: 0 }],
    });
    expect(res).toMatchObject({ ok: true, value: { points: [{ profitCents: -200 }] } });
  });

  it("rejects an unknown range", () => {
    expect(salesSeries({ range: "1Y", currency: "USD", interval: "1d", points: [] }).ok).toBe(false);
  });
});

describe("updates and questions", () => {
  it("accepts a page of updates", () => {
    const res = updatePage({ data: [{ id: "u", title: "T", body: "B", postedAt: "2026-11-20T10:00:00Z" }], nextCursor: null });
    expect(res).toMatchObject({ ok: true });
  });

  it("accepts a question with or without an answer", () => {
    const q = { id: "q", body: "Where?", askedBy: "Amina R.", askedAt: "2026-11-21T09:00:00Z", answer: null };
    expect(question(q)).toEqual({ ok: true, value: q });
    expect(questionPage({ data: [{ ...q, answer: { body: "Sylhet", answeredAt: "2026-11-21T15:00:00Z" } }], nextCursor: null })).toMatchObject({ ok: true });
  });
});

describe("companyDetail", () => {
  it("accepts a full company", () => {
    expect(companyDetail(makeCompanyDetail())).toEqual({ ok: true, value: makeCompanyDetail() });
  });

  it("fills sales channels, documents and following when left out", () => {
    const rest: Record<string, unknown> = { ...makeCompanyDetail() };
    delete rest.salesChannels;
    delete rest.documents;
    delete rest.following;
    expect(companyDetail(rest)).toMatchObject({ ok: true, value: { salesChannels: [], documents: [], following: false } });
  });

  it("loads a company without a trust profile, and drops what it doesn't know", () => {
    const rest: Record<string, unknown> = { ...makeCompanyDetail() };
    for (const key of ["legalName", "address", "socialLinks", "leaders", "certifications", "trustChecks", "annualRevenueCents"]) delete rest[key];
    expect(companyDetail(rest)).toMatchObject({
      ok: true,
      value: { legalName: null, address: { line: null, city: null, postalCode: null, country: null }, socialLinks: {}, leaders: [], certifications: [], trustChecks: [], annualRevenueCents: null },
    });
    const odd = { ...makeCompanyDetail(), socialLinks: { linkedin: "javascript:alert(1)", x: "https://x.com/t", myspace: "https://m.s" }, trustChecks: ["tax", "tax", "mind_reading"] };
    expect(companyDetail(odd)).toMatchObject({ ok: true, value: { socialLinks: { x: "https://x.com/t" }, trustChecks: ["tax"] } });
    expect(companyDetail({ ...makeCompanyDetail(), socialLinks: [], trustChecks: "tax" })).toMatchObject({ ok: true, value: { socialLinks: {}, trustChecks: [] } });
  });
});

describe("homeFeed and investment", () => {
  it("accepts Home with an investment and a product", () => {
    const res = homeFeed({ returningSoon: [makeInvestment()], suggested: [makeProductSummary()] });
    expect(res).toEqual({ ok: true, value: { returningSoon: [makeInvestment()], suggested: [makeProductSummary()] } });
  });

  it("reads an unknown investment status as calculating", () => {
    expect(investment({ ...makeInvestment(), status: "frozen" })).toMatchObject({ ok: true, value: { status: "calculating" } });
  });

  it("accepts a paid-out investment with a loss", () => {
    const result = { payoutCents: 98_500, profitCents: -1_500, transactionFeeCents: 0, endUnitValue: 118.2, paidOutAt: "2026-11-30T15:17:04Z" };
    expect(investment({ ...makeInvestment(), status: "paid_out", result })).toMatchObject({ ok: true, value: { result } });
  });

  it("checks the document link", () => {
    expect(documentLink({ url: "https://cdn.example/x", expiresAt: "2026-11-30T00:00:00Z" }).ok).toBe(true);
    expect(documentLink({ url: "x" }).ok).toBe(false);
  });
});
