import { isApiConfigured } from "@/lib/api/config";
import { getInvestment, getInvestmentEvents, getInvestments, getPortfolioSummary, investmentsPath } from "@/lib/api/portfolio-data";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeInvestment } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

const summary = { currency: "USD", investedNowCents: 500_000, currentValueCents: 503_200, allTimeProfitCents: -1_500 };
const events = [
  { type: "invested", at: "2026-11-29T15:17:00Z" },
  { type: "started", at: "2026-11-29T15:17:01Z" },
];

describe("portfolio data", () => {
  useApiMock();
  let log: jest.SpyInstance;
  beforeEach(() => {
    jest.mocked(isApiConfigured).mockReturnValue(true);
    log = jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  it("builds the list query", () => {
    expect(investmentsPath("active")).toBe("/investments?status=active");
    expect(investmentsPath("completed", "c 2")).toBe("/investments?status=completed&cursor=c+2");
  });

  it("reads each endpoint at its path", async () => {
    apiMock.succeedsWith({});
    const calls: Array<[() => Promise<unknown>, string]> = [
      [() => getPortfolioSummary(), "/portfolio/summary"],
      [() => getInvestments("cancelled"), "/investments?status=cancelled"],
      [() => getInvestment("inv/1"), "/investments/inv%2F1"],
      [() => getInvestmentEvents("inv_1"), "/investments/inv_1/events"],
    ];
    for (const [call, endpoint] of calls) {
      await call();
      expect(apiMock.lastCall()).toEqual({ endpoint });
    }
  });

  it("checks the summary, a page and one investment", async () => {
    apiMock.succeedsWith(summary);
    await expect(getPortfolioSummary()).resolves.toMatchObject({ ok: true, data: summary });

    apiMock.succeedsWith({ data: [makeInvestment(), { id: "broken" }], nextCursor: "c2" });
    await expect(getInvestments("active", "c1")).resolves.toMatchObject({ ok: true, data: { data: [makeInvestment()], nextCursor: "c2" } });
    expect(log).toHaveBeenCalledWith(expect.stringContaining("[api contract] dropped investment"));

    apiMock.succeedsWith(makeInvestment({ status: "settling" as never }));
    await expect(getInvestment("inv_2")).resolves.toMatchObject({ ok: true, data: { status: "calculating" } });
  });

  it("reads the timeline as a list or { data }, dropping events it doesn't know", async () => {
    apiMock.succeedsWith([...events, { type: "audited", at: "2026-11-29T15:18:00Z" }]);
    await expect(getInvestmentEvents("inv_3")).resolves.toMatchObject({ ok: true, data: events.map((e) => ({ type: e.type })) });
    expect(log).toHaveBeenCalledWith(expect.stringContaining("[api contract] dropped investment event"));

    apiMock.succeedsWith({ data: events });
    await expect(getInvestmentEvents("inv_4")).resolves.toMatchObject({ ok: true, data: [{ type: "invested" }, { type: "started" }] });
  });

  it("turns a wrong shape into a contract error", async () => {
    apiMock.succeedsWith({ ...summary, allTimeProfitCents: "12.50" });
    await expect(getPortfolioSummary()).resolves.toMatchObject({ ok: false, error: { code: "contract_mismatch" } });
    apiMock.succeedsWith({ events: [] });
    await expect(getInvestmentEvents("inv_5")).resolves.toMatchObject({ ok: false, error: { code: "contract_mismatch" } });
  });

  it("says 'not connected' without an API", async () => {
    jest.mocked(isApiConfigured).mockReturnValue(false);
    await expect(getPortfolioSummary()).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    expect(apiMock.callCount()).toBe(0);
  });
});
