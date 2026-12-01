import { cancelInvestment, loadEstimate, setAutoRenew, startInvestment } from "@/actions/invest/invest";
import { isApiConfigured } from "@/lib/api/config";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeInvestEstimate, makeInvestment } from "@/test/factories";
import type { NewInvestment } from "@/types/investment";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

const KEY = "7f1c9a52-3d4e-4b8a-9c11-2f6e5d4c3b2a";
const SLUG = "dhaka-tea-co-premium-blend";
const input: NewInvestment = { productSlug: SLUG, plan: "low_risk", lockDays: 15, amountCents: 100_000, autoRenew: false, acceptedRisk: true };

describe("invest actions", () => {
  useApiMock();
  let log: jest.SpyInstance;
  beforeEach(() => {
    jest.mocked(isApiConfigured).mockReturnValue(true);
    log = jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  describe("loadEstimate", () => {
    it("asks for the estimate with the plan, lock and amount", async () => {
      apiMock.succeedsWith(makeInvestEstimate());
      await expect(loadEstimate(SLUG, "low_risk", 15, 100_000)).resolves.toEqual({ ok: true, data: makeInvestEstimate() });
      expect(apiMock.lastCall()).toEqual({ endpoint: `/products/${SLUG}/estimate?plan=low_risk&lockDays=15&amountCents=100000` });
    });

    it("reads an unknown basis as a company forecast", async () => {
      apiMock.succeedsWith({ ...makeInvestEstimate(), basis: "ai_guess" });
      await expect(loadEstimate(SLUG, "high_risk", 1, 100_000)).resolves.toMatchObject({ ok: true, data: { basis: "company_forecast" } });
    });

    it("shows the error state when the answer doesn't match the contract", async () => {
      apiMock.succeedsWith({ ...makeInvestEstimate(), goodCents: "1031.00" });
      await expect(loadEstimate(SLUG, "high_risk", 1, 100_000)).resolves.toMatchObject({ ok: false, error: { code: "contract_mismatch" } });
      expect(log).toHaveBeenCalledWith(expect.stringContaining("[api contract] GET /products/{slug}/estimate"));
    });

    it("refuses a bad slug, plan, lock or amount without calling the API", async () => {
      await expect(loadEstimate("../admin", "high_risk", 1, 100_000)).resolves.toMatchObject({ ok: false, error: { fields: { product: expect.any(String) } } });
      await expect(loadEstimate(SLUG, "medium" as never, 1, 100_000)).resolves.toMatchObject({ ok: false, error: { fields: { plan: expect.any(String) } } });
      await expect(loadEstimate(SLUG, "high_risk", 7, 100_000)).resolves.toMatchObject({ ok: false, error: { fields: { plan: expect.any(String) } } });
      await expect(loadEstimate(SLUG, "low_risk", 15, 10.5)).resolves.toMatchObject({ ok: false, error: { fields: { amount: expect.any(String) } } });
      await expect(loadEstimate(SLUG, "low_risk", 15, 0)).resolves.toMatchObject({ ok: false });
      expect(apiMock.callCount()).toBe(0);
    });

    it("says the service isn't connected without an API", async () => {
      jest.mocked(isApiConfigured).mockReturnValue(false);
      await expect(loadEstimate(SLUG, "high_risk", 1, 100_000)).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    });
  });

  describe("startInvestment", () => {
    it("posts the investment with its Idempotency-Key", async () => {
      apiMock.succeedsWith(makeInvestment(), 201);
      await expect(startInvestment(input, KEY)).resolves.toEqual({ ok: true, data: makeInvestment() });
      expect(apiMock.lastCall()).toEqual({ endpoint: "/investments", method: "POST", data: input, idempotencyKey: KEY });
    });

    it("sends only the fields the contract names", async () => {
      apiMock.succeedsWith(makeInvestment(), 201);
      await startInvestment({ ...input, userId: "someone-else" } as never, KEY);
      expect(apiMock.lastCall().data).toEqual(input);
    });

    it("refuses bad input without calling the API", async () => {
      await expect(startInvestment({ ...input, productSlug: "" }, KEY)).resolves.toMatchObject({ ok: false });
      await expect(startInvestment({ ...input, plan: "high_risk" }, KEY)).resolves.toMatchObject({ ok: false, error: { fields: { plan: expect.any(String) } } });
      await expect(startInvestment({ ...input, amountCents: -1 }, KEY)).resolves.toMatchObject({ ok: false, error: { fields: { amount: expect.any(String) } } });
      await expect(startInvestment({ ...input, autoRenew: "yes" as never }, KEY)).resolves.toMatchObject({ ok: false });
      await expect(startInvestment({ ...input, acceptedRisk: false as never }, KEY)).resolves.toMatchObject({
        ok: false,
        error: { fields: { acceptedRisk: "Tick this to continue" } },
      });
      await expect(startInvestment(input, "not-a-key")).resolves.toMatchObject({ ok: false });
      await expect(startInvestment(undefined as never, KEY)).resolves.toMatchObject({ ok: false });
      expect(apiMock.callCount()).toBe(0);
    });

    it("says the service isn't connected without an API", async () => {
      jest.mocked(isApiConfigured).mockReturnValue(false);
      await expect(startInvestment(input, KEY)).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    });

    it("gives plain words for the known error codes", async () => {
      apiMock.failsWith({ code: "campaign_closed", message: "Window ended" }, 409);
      await expect(startInvestment(input, KEY)).resolves.toMatchObject({ ok: false, error: { message: expect.stringMatching(/just closed/) } });
      apiMock.failsWith({ code: "insufficient_funds", message: "No" }, 409);
      await expect(startInvestment(input, KEY)).resolves.toMatchObject({ ok: false, error: { message: expect.stringMatching(/Available/) } });
    });

    it("puts a limit error under the amount, keeping the API's wording", async () => {
      apiMock.failsWith({ code: "below_minimum", message: "The smallest investment is $50.00" }, 422);
      await expect(startInvestment(input, KEY)).resolves.toMatchObject({
        ok: false,
        error: { message: "The smallest investment is $50.00", fields: { amount: "The smallest investment is $50.00" } },
      });
      apiMock.failsWith({ code: "above_maximum", message: "Too much", fields: { amount: "The most is $5,000.00" } }, 422);
      await expect(startInvestment(input, KEY)).resolves.toMatchObject({ ok: false, error: { fields: { amount: "The most is $5,000.00" } } });
    });

    it("passes the space left through on not_enough_space", async () => {
      apiMock.failsWith({ code: "not_enough_space", message: "Full", spaceLeftCents: 12_000 }, 409);
      await expect(startInvestment(input, KEY)).resolves.toMatchObject({ ok: false, error: { code: "not_enough_space", spaceLeftCents: 12_000 } });
    });
  });

  describe("cancelInvestment", () => {
    it("cancels with its Idempotency-Key", async () => {
      apiMock.succeedsWith(makeInvestment({ status: "cancelled" }));
      await expect(cancelInvestment("inv_8f2c", KEY)).resolves.toMatchObject({ ok: true, data: { status: "cancelled" } });
      expect(apiMock.lastCall()).toEqual({ endpoint: "/investments/inv_8f2c/cancel", method: "POST", idempotencyKey: KEY });
    });

    it("says when the 15 minutes have passed", async () => {
      apiMock.failsWith({ code: "cancel_window_passed", message: "Too late" }, 409);
      await expect(cancelInvestment("inv_8f2c", KEY)).resolves.toMatchObject({ ok: false, error: { message: expect.stringMatching(/can no longer be cancelled/) } });
    });

    it("refuses a bad id or key, and works only with an API", async () => {
      await expect(cancelInvestment("../x", KEY)).resolves.toMatchObject({ ok: false });
      await expect(cancelInvestment("inv_8f2c", "")).resolves.toMatchObject({ ok: false });
      expect(apiMock.callCount()).toBe(0);
      jest.mocked(isApiConfigured).mockReturnValue(false);
      await expect(cancelInvestment("inv_8f2c", KEY)).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    });
  });

  describe("setAutoRenew", () => {
    it("patches auto-renew", async () => {
      apiMock.succeedsWith(makeInvestment({ autoRenew: false }));
      await expect(setAutoRenew("inv_8f2c", false)).resolves.toMatchObject({ ok: true, data: { autoRenew: false } });
      expect(apiMock.lastCall()).toEqual({ endpoint: "/investments/inv_8f2c", method: "PATCH", data: { autoRenew: false } });
    });

    it("refuses a bad id or value, and works only with an API", async () => {
      await expect(setAutoRenew("", true)).resolves.toMatchObject({ ok: false });
      await expect(setAutoRenew("inv_8f2c", "on" as never)).resolves.toMatchObject({ ok: false });
      expect(apiMock.callCount()).toBe(0);
      jest.mocked(isApiConfigured).mockReturnValue(false);
      await expect(setAutoRenew("inv_8f2c", true)).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    });
  });
});
