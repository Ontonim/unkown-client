import { loadInvestments } from "@/actions/portfolio/portfolio";
import { isApiConfigured } from "@/lib/api/config";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeInvestment } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

describe("portfolio actions", () => {
  useApiMock();
  beforeEach(() => jest.mocked(isApiConfigured).mockReturnValue(true));

  it("loads the next page of a tab", async () => {
    apiMock.succeedsWith({ data: [makeInvestment()], nextCursor: null });
    await expect(loadInvestments("completed", "c2")).resolves.toEqual({ ok: true, data: { data: [makeInvestment()], nextCursor: null } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/investments?status=completed&cursor=c2" });
  });

  it("passes the API's error on", async () => {
    apiMock.failsWith({ code: "network_error", message: "Offline." });
    await expect(loadInvestments("active", "c2")).resolves.toMatchObject({ ok: false, error: { code: "network_error", message: "Offline." } });
  });

  it("refuses a bad tab or cursor without calling the API", async () => {
    await expect(loadInvestments("paid_out" as never, "c2")).resolves.toMatchObject({ ok: false, error: { fields: { status: expect.any(String) } } });
    await expect(loadInvestments("active", "")).resolves.toMatchObject({ ok: false, error: { fields: { cursor: expect.any(String) } } });
    expect(apiMock.callCount()).toBe(0);
  });
});
