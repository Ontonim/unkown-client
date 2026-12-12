import { startRoundInvestment } from "@/actions/invest/invest";
import { isApiConfigured } from "@/lib/api/config";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeInvestment } from "@/test/factories";
import type { NewRoundInvestment } from "@/types/investment";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

const KEY = "7f1c9a52-3d4e-4b8a-9c11-2f6e5d4c3b2a";
const SLUG = "ai-data-centre";
const low: NewRoundInvestment = { productSlug: SLUG, plan: "low_risk", slotHours: null, amountCents: 100_000, acceptedRisk: true };
const high: NewRoundInvestment = { ...low, plan: "high_risk", slotHours: 8 };
const roundInvestment = makeInvestment({ autoRenew: false, round: { slotHours: 8, returnPercent: null, resultAt: "2026-12-09T23:00:00.000Z", reason: null } });

describe("startRoundInvestment", () => {
  useApiMock();
  beforeEach(() => jest.mocked(isApiConfigured).mockReturnValue(true));

  it("posts a Low risk round with no slot and never auto-renewed", async () => {
    apiMock.succeedsWith(makeInvestment({ round: { slotHours: null, returnPercent: 6.5, resultAt: "2026-12-31T00:00:00.000Z", reason: null } }), 201);
    await expect(startRoundInvestment(low, KEY)).resolves.toMatchObject({ ok: true, data: { round: { returnPercent: 6.5 } } });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/investments",
      method: "POST",
      data: { productSlug: SLUG, plan: "low_risk", slotHours: null, amountCents: 100_000, autoRenew: false, acceptedRisk: true },
      idempotencyKey: KEY,
    });
  });

  it("posts a High risk round with its slot, and reads the hidden result as null", async () => {
    apiMock.succeedsWith(roundInvestment, 201);
    await expect(startRoundInvestment(high, KEY)).resolves.toEqual({ ok: true, data: roundInvestment });
    expect(apiMock.lastCall()?.data).toMatchObject({ plan: "high_risk", slotHours: 8 });
  });

  it("refuses a bad slot, plan, amount, risk box or key without calling the API", async () => {
    const field = async (input: unknown, key = KEY) => {
      const res = await startRoundInvestment(input as NewRoundInvestment, key);
      return res.ok ? null : Object.keys(res.error.fields ?? {})[0];
    };
    expect(await field({ ...low, productSlug: "../x" })).toBe("product");
    expect(await field({ ...low, plan: "medium" })).toBe("plan");
    expect(await field({ ...high, slotHours: 6 })).toBe("slotHours");
    expect(await field({ ...high, slotHours: null })).toBe("slotHours");
    expect(await field({ ...low, slotHours: 8 })).toBe("slotHours");
    expect(await field({ ...low, amountCents: 0 })).toBe("amount");
    expect(await field({ ...low, acceptedRisk: false })).toBe("acceptedRisk");
    expect(await field(low, "nope")).toBe("amount");
    expect(apiMock.callCount()).toBe(0);
  });

  it("says the service isn't connected without an API", async () => {
    jest.mocked(isApiConfigured).mockReturnValue(false);
    await expect(startRoundInvestment(low, KEY)).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
  });

  it("says plainly when the cancel window has passed", async () => {
    apiMock.failsWith({ code: "cancel_window_passed", message: "x" }, 409);
    const { cancelInvestment } = await import("@/actions/invest/invest");
    await expect(cancelInvestment("inv_1", KEY)).resolves.toMatchObject({ ok: false, error: { message: "This investment can no longer be cancelled. The time to cancel has passed." } });
  });
});
