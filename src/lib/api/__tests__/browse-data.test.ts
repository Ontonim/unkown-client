import {
  getCompany,
  getHome,
  getProduct,
  getProducts,
  getQuestions,
  getSales,
  getUnitValue,
  getUpdates,
  getWatchlist,
} from "@/lib/api/browse-data";
import { isApiConfigured } from "@/lib/api/config";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeCompanyDetail, makeProductDetail } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

describe("browse data", () => {
  useApiMock();
  let log: jest.SpyInstance;
  beforeEach(() => {
    jest.mocked(isApiConfigured).mockReturnValue(true);
    log = jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  it("reads each endpoint at its path", async () => {
    apiMock.succeedsWith({});
    const calls: Array<[() => Promise<unknown>, string]> = [
      [() => getProducts({ plan: "high_risk", cursor: "c" }), "/products?plan=high_risk&cursor=c"],
      [() => getProduct("tea"), "/products/tea"],
      [() => getUnitValue("tea", "1M"), "/products/tea/unit-value?range=1M"],
      [() => getSales("tea", "30D"), "/products/tea/sales?range=30D"],
      [() => getUpdates("tea"), "/products/tea/updates"],
      [() => getQuestions("tea", "c2"), "/products/tea/questions?cursor=c2"],
      [() => getCompany("tea-co"), "/companies/tea-co"],
      [() => getWatchlist(), "/watchlist"],
      [() => getHome(), "/home"],
    ];
    for (const [call, endpoint] of calls) {
      await call();
      expect(apiMock.lastCall()).toEqual({ endpoint });
    }
  });

  it("returns a checked product and company", async () => {
    apiMock.succeedsWith(makeProductDetail());
    await expect(getProduct("tea")).resolves.toMatchObject({ ok: true, data: makeProductDetail() });
    apiMock.succeedsWith(makeCompanyDetail());
    await expect(getCompany("tea-co")).resolves.toMatchObject({ ok: true, data: makeCompanyDetail() });
  });

  it("keeps the 404 status so the page can show Not found", async () => {
    apiMock.failsWith({ code: "not_found" }, 404);
    await expect(getProduct("nope")).resolves.toMatchObject({ ok: false, status: 404 });
  });

  it("reports a missing API without calling it", async () => {
    jest.mocked(isApiConfigured).mockReturnValue(false);
    await expect(getHome()).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    expect(apiMock.callCount()).toBe(0);
  });
});
