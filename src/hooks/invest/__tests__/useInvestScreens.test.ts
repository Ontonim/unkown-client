/** @jest-environment jsdom */
import * as actions from "@/actions/invest/invest";
import { ESTIMATE_DELAY_MS, RISK_BOX_ID, UNSURE_MESSAGE, useCancelFlow, useInvestFlow } from "@/hooks/invest/useInvestScreens";
import { draftKey } from "@/lib/invest/invest";
import { makeInvestEstimate, makeInvestment, makeProductDetail, makeWalletSummary } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

const router = { push: jest.fn(), replace: jest.fn(), refresh: jest.fn() };
// The search params follow the jsdom URL, which the flow changes with pushState and replaceState.
jest.mock("next/navigation", () => ({ useRouter: () => router, useSearchParams: () => new URLSearchParams(window.location.search) }));
jest.mock("@/actions/invest/invest", () => ({
  cancelInvestment: jest.fn(),
  loadEstimate: jest.fn(),
  setAutoRenew: jest.fn(),
  startInvestment: jest.fn(),
}));

const product = makeProductDetail();
const SLUG = product.slug;
const rich = makeWalletSummary({ availableCents: 1_000_000 });
const submitEvent = () => ({ preventDefault: jest.fn() }) as never;
const fail = (code: string, message: string, extra: Record<string, unknown> = {}) => ({ ok: false as const, error: { code, message, ...extra } });
const estimateOk = (over = {}) => ({ ok: true as const, data: makeInvestEstimate(over) });

const scrollTo = jest.fn();
beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  window.scrollTo = scrollTo as never;
  window.history.replaceState(null, "", "/");
});

/** Renders the flow, types an amount and opens the review. */
async function atReview(summary = rich, amount = "1000") {
  const view = renderHook(() => useInvestFlow(product, summary));
  act(() => view.result.current.setAmountText(amount));
  jest.mocked(actions.loadEstimate).mockResolvedValueOnce(estimateOk({ amountCents: Number(amount) * 100 }));
  await act(() => view.result.current.review(submitEvent()));
  expect(view.result.current.stage.name).toBe("review");
  return view;
}

describe("useInvestFlow: choosing", () => {
  afterEach(() => jest.useRealTimers());

  it("starts on High risk, and the lock only matters for Low risk", () => {
    const { result } = renderHook(() => useInvestFlow(product, rich));
    expect(result.current).toMatchObject({ plan: "high_risk", lockDays: 1, stage: { name: "form" }, needCents: 0, estimate: null });
    act(() => result.current.pickPlan("low_risk"));
    act(() => result.current.pickLock(15));
    expect(result.current).toMatchObject({ plan: "low_risk", lowRiskLock: 15, lockDays: 15 });
  });

  it("keeps only money characters in the amount", () => {
    const { result } = renderHook(() => useInvestFlow(product, rich));
    act(() => result.current.setAmountText("$1,000.5a"));
    expect(result.current.amountText).toBe("1,000.5");
  });

  it("says why a typed amount gets no estimate, and nothing before typing", () => {
    const { result } = renderHook(() => useInvestFlow(product, rich));
    expect(result.current.amountHint).toBeNull();
    act(() => result.current.setAmountText("40"));
    expect(result.current.amountHint).toBe("The smallest investment is $50.00");
    act(() => result.current.setAmountText("100"));
    expect(result.current.amountHint).toBeNull();
  });

  it("asks for the estimate once typing pauses, and drops a late answer for an old amount", async () => {
    jest.useFakeTimers();
    const { result } = renderHook(() => useInvestFlow(product, rich));
    let answerOld: (v: unknown) => void = () => {};
    jest.mocked(actions.loadEstimate).mockImplementationOnce(() => new Promise((resolve) => (answerOld = resolve as never)));

    act(() => result.current.setAmountText("500"));
    await act(async () => jest.advanceTimersByTime(ESTIMATE_DELAY_MS));
    expect(actions.loadEstimate).toHaveBeenLastCalledWith(SLUG, "high_risk", 1, 50_000);

    jest.mocked(actions.loadEstimate).mockResolvedValueOnce(estimateOk());
    act(() => result.current.setAmountText("1000"));
    await act(async () => jest.advanceTimersByTime(ESTIMATE_DELAY_MS));
    expect(result.current.estimate?.amountCents).toBe(100_000);

    await act(async () => answerOld(estimateOk({ amountCents: 50_000 })));
    expect(result.current.estimate?.amountCents).toBe(100_000);
  });

  it("shows why the estimate didn't load, and asks nothing for a bad amount", async () => {
    jest.useFakeTimers();
    const { result } = renderHook(() => useInvestFlow(product, rich));
    jest.mocked(actions.loadEstimate).mockResolvedValueOnce(fail("server_error", "Try later."));
    act(() => result.current.setAmountText("1000"));
    await act(async () => jest.advanceTimersByTime(ESTIMATE_DELAY_MS));
    expect(result.current).toMatchObject({ estimate: null, estimateError: "Try later." });

    act(() => result.current.setAmountText("1"));
    await act(async () => jest.advanceTimersByTime(ESTIMATE_DELAY_MS));
    expect(actions.loadEstimate).toHaveBeenCalledTimes(1);
    expect(result.current.estimateError).toBeNull();
  });
});

describe("useInvestFlow: review", () => {
  it("stops on a missing or bad amount", async () => {
    const { result } = renderHook(() => useInvestFlow(product, rich));
    await act(() => result.current.review(submitEvent()));
    expect(result.current.fields.amount).toMatch(/enter an amount/i);
    act(() => result.current.setAmountText("10"));
    expect(result.current.fields.amount).toBeUndefined();
    await act(() => result.current.review(submitEvent()));
    expect(result.current.fields.amount).toBe("The smallest investment is $50.00");
    expect(actions.loadEstimate).not.toHaveBeenCalled();
  });

  it("asks for a plan when the product offers none", async () => {
    const { result } = renderHook(() => useInvestFlow(makeProductDetail({ plans: [] }), rich));
    act(() => result.current.setAmountText("1000"));
    await act(() => result.current.review(submitEvent()));
    expect(result.current.fields.plan).toBe("Choose a plan.");
  });

  it("goes to Deposit for the difference and keeps the choices for the way back", async () => {
    const { result } = renderHook(() => useInvestFlow(product, makeWalletSummary({ availableCents: 65_000 })));
    act(() => result.current.pickPlan("low_risk"));
    act(() => result.current.pickLock(15));
    act(() => result.current.setAmountText("1000"));
    expect(result.current.needCents).toBe(35_000);
    await act(() => result.current.review(submitEvent()));
    expect(router.push).toHaveBeenCalledWith(`/app/wallet/deposit?need=35000&product=${SLUG}`);
    expect(JSON.parse(sessionStorage.getItem(draftKey(SLUG)) ?? "null")).toEqual({ plan: "low_risk", lowRiskLock: 15, amountText: "1000" });
  });

  it("picks the choices back up after Deposit, once", () => {
    sessionStorage.setItem(draftKey(SLUG), JSON.stringify({ plan: "low_risk", lowRiskLock: 15, amountText: "1000" }));
    const { result } = renderHook(() => useInvestFlow(product, rich));
    expect(result.current).toMatchObject({ plan: "low_risk", lowRiskLock: 15, amountText: "1000" });
    expect(sessionStorage.getItem(draftKey(SLUG))).toBeNull();
  });

  it("ignores a saved plan the product no longer offers", () => {
    sessionStorage.setItem(draftKey(SLUG), JSON.stringify({ plan: "low_risk", lowRiskLock: 7, amountText: "200" }));
    const { result } = renderHook(() => useInvestFlow(makeProductDetail({ plans: ["high_risk"] }), rich));
    expect(result.current).toMatchObject({ plan: "high_risk", amountText: "200" });
  });

  it("opens the review with the estimate and a fresh, unticked risk box, at the top of the page", async () => {
    const { result } = await atReview();
    expect(result.current.stage).toEqual({ name: "review", estimate: makeInvestEstimate() });
    expect(result.current.acceptedRisk).toBe(false);
    expect(scrollTo).toHaveBeenCalledTimes(1);
    act(() => result.current.backToForm());
    expect(result.current.stage.name).toBe("form");
    expect(scrollTo).toHaveBeenCalledTimes(2);
  });

  it("puts the review in the URL, and the browser's Back returns to the form with the amount kept", async () => {
    const view = await atReview();
    expect(window.location.search).toBe("?step=review");
    // Back: the URL drops ?step=review.
    act(() => window.history.replaceState(null, "", "/"));
    view.rerender();
    expect(view.result.current).toMatchObject({ stage: { name: "form" }, amountText: "1000", plan: "high_risk" });
  });

  it("drops ?step=review when there is no review to show (a reload)", () => {
    window.history.replaceState(null, "", "/?step=review&x=1");
    const { result } = renderHook(() => useInvestFlow(product, rich));
    expect(result.current.stage.name).toBe("form");
    expect(window.location.search).toBe("?x=1");
  });

  it("stays on the form when the review's estimate fails", async () => {
    const { result } = renderHook(() => useInvestFlow(product, rich));
    act(() => result.current.setAmountText("1000"));
    jest.mocked(actions.loadEstimate).mockResolvedValueOnce(fail("network_error", "Offline."));
    await act(() => result.current.review(submitEvent()));
    expect(result.current).toMatchObject({ stage: { name: "form" }, error: "Offline." });

    jest.mocked(actions.loadEstimate).mockResolvedValueOnce(fail("validation_failed", "x", { fields: { amount: "Too much." } }));
    await act(() => result.current.review(submitEvent()));
    expect(result.current.fields.amount).toBe("Too much.");
  });
});

describe("useInvestFlow: confirm", () => {
  it("asks for the risk box first, and moves focus to it", async () => {
    const box = document.createElement("input");
    box.id = RISK_BOX_ID;
    document.body.append(box);
    const { result } = await atReview();
    await act(() => result.current.confirm());
    expect(result.current.fields.acceptedRisk).toBe("Tick this to continue");
    expect(document.activeElement).toBe(box);
    box.remove();
    act(() => result.current.setAcceptedRisk(true));
    expect(result.current.fields.acceptedRisk).toBeUndefined();
    expect(actions.startInvestment).not.toHaveBeenCalled();
  });

  it("starts the investment, shows it, and refreshes the balance", async () => {
    sessionStorage.setItem(draftKey(SLUG), "stale");
    const vibrate = jest.fn();
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
    const { result } = await atReview();
    act(() => result.current.setAutoRenew(true));
    act(() => result.current.setAcceptedRisk(true));
    jest.mocked(actions.startInvestment).mockResolvedValueOnce({ ok: true, data: makeInvestment() });
    await act(() => result.current.confirm());
    expect(actions.startInvestment).toHaveBeenCalledWith(
      { productSlug: SLUG, plan: "high_risk", lockDays: 1, amountCents: 100_000, autoRenew: true, acceptedRisk: true },
      expect.stringMatching(/^[0-9a-f-]{36}$/),
    );
    expect(result.current.stage).toEqual({ name: "done", investment: makeInvestment() });
    expect(router.refresh).toHaveBeenCalled();
    expect(vibrate).toHaveBeenCalled();
    expect(sessionStorage.getItem(draftKey(SLUG))).toBeNull();
  });

  it("retries an unsure attempt with the same key, so it can't invest twice", async () => {
    const { result } = await atReview();
    act(() => result.current.setAcceptedRisk(true));
    jest.mocked(actions.startInvestment).mockResolvedValueOnce(fail("timeout", "Slow."));
    await act(() => result.current.confirm());
    expect(result.current.error).toBe(UNSURE_MESSAGE);
    jest.mocked(actions.startInvestment).mockResolvedValueOnce({ ok: true, data: makeInvestment() });
    await act(() => result.current.confirm());
    const keys = jest.mocked(actions.startInvestment).mock.calls.map((c) => c[1]);
    expect(keys[0]).toBe(keys[1]);
  });

  it("shows other errors as they come", async () => {
    const { result } = await atReview();
    act(() => result.current.setAcceptedRisk(true));
    jest.mocked(actions.startInvestment).mockResolvedValueOnce(fail("rate_limited", "Slow down."));
    await act(() => result.current.confirm());
    expect(result.current).toMatchObject({ stage: { name: "review" }, error: "Slow down." });
  });

  it("sends an investor without an approved identity check to it, remembering the product", async () => {
    const { result } = await atReview();
    act(() => result.current.setAcceptedRisk(true));
    jest.mocked(actions.startInvestment).mockResolvedValueOnce(fail("kyc_required", "KYC"));
    await act(() => result.current.confirm());
    expect(router.push).toHaveBeenCalledWith(`/app/account/identity?product=${SLUG}`);
  });

  it("says when the product just closed", async () => {
    const { result } = await atReview();
    act(() => result.current.setAcceptedRisk(true));
    jest.mocked(actions.startInvestment).mockResolvedValueOnce(fail("campaign_closed", "This product just closed."));
    await act(() => result.current.confirm());
    expect(result.current.stage).toEqual({ name: "closed", message: "This product just closed." });
  });

  it("offers the space that is left, with a new estimate", async () => {
    const { result } = await atReview();
    act(() => result.current.setAcceptedRisk(true));
    jest.mocked(actions.startInvestment).mockResolvedValueOnce(fail("not_enough_space", "Full.", { spaceLeftCents: 12_000 }));
    jest.mocked(actions.loadEstimate).mockResolvedValueOnce(estimateOk({ amountCents: 12_000 }));
    await act(() => result.current.confirm());
    expect(actions.loadEstimate).toHaveBeenLastCalledWith(SLUG, "high_risk", 1, 12_000);
    expect(result.current).toMatchObject({ amountText: "120.00", stage: { name: "review", estimate: { amountCents: 12_000 } }, acceptedRisk: false });
    expect(result.current.notice).toBe("Only $120.00 of space is left. We've changed your amount to $120.00.");
  });

  it("calls it full when the space left is below the smallest investment", async () => {
    const { result } = await atReview();
    act(() => result.current.setAcceptedRisk(true));
    jest.mocked(actions.startInvestment).mockResolvedValueOnce(fail("not_enough_space", "Full.", { spaceLeftCents: 100 }));
    await act(() => result.current.confirm());
    expect(result.current.stage).toMatchObject({ name: "closed", message: expect.stringMatching(/filled up/) });
  });

  it("goes back to the amount on a limit error", async () => {
    const { result } = await atReview();
    act(() => result.current.setAcceptedRisk(true));
    jest.mocked(actions.startInvestment).mockResolvedValueOnce(fail("above_maximum", "Too much.", { fields: { amount: "The most is $5,000.00" } }));
    await act(() => result.current.confirm());
    expect(result.current).toMatchObject({ stage: { name: "form" }, fields: { amount: "The most is $5,000.00" } });

    const second = await atReview();
    act(() => second.result.current.setAcceptedRisk(true));
    jest.mocked(actions.startInvestment).mockResolvedValueOnce(fail("validation_failed", "Check the plan."));
    await act(() => second.result.current.confirm());
    expect(second.result.current).toMatchObject({ stage: { name: "form" }, error: "Check the plan." });
  });

  it("goes back to the amount and refreshes the balance when the wallet is short", async () => {
    const { result } = await atReview();
    act(() => result.current.setAcceptedRisk(true));
    jest.mocked(actions.startInvestment).mockResolvedValueOnce(fail("insufficient_funds", "Not enough."));
    await act(() => result.current.confirm());
    expect(result.current).toMatchObject({ stage: { name: "form" }, error: "Not enough." });
    expect(router.refresh).toHaveBeenCalled();
  });

  it("does nothing outside the review", async () => {
    const { result } = renderHook(() => useInvestFlow(product, rich));
    await act(() => result.current.confirm());
    expect(actions.startInvestment).not.toHaveBeenCalled();
  });
});

describe("useCancelFlow", () => {
  const NOW = Date.parse("2026-11-29T15:20:00.000Z");
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });
  afterEach(() => jest.useRealTimers());

  it("counts down the 15 minutes and cancels with no fees", async () => {
    const { result } = renderHook(() => useCancelFlow(makeInvestment()));
    await act(async () => jest.advanceTimersByTime(0));
    expect(result.current).toMatchObject({ canCancel: true, msLeft: 12 * 60_000, cancelled: false, open: false });

    act(() => result.current.askCancel());
    expect(result.current.open).toBe(true);
    act(() => result.current.keep());
    expect(result.current.open).toBe(false);

    act(() => result.current.askCancel());
    jest.mocked(actions.cancelInvestment).mockResolvedValueOnce({ ok: true, data: makeInvestment({ status: "cancelled" }) });
    await act(() => result.current.confirmCancel());
    expect(actions.cancelInvestment).toHaveBeenCalledWith("inv_8f2c", expect.stringMatching(/^[0-9a-f-]{36}$/));
    expect(result.current).toMatchObject({ cancelled: true, canCancel: false, open: false });
    expect(router.refresh).toHaveBeenCalled();
  });

  it("can't cancel once the window has passed", async () => {
    const { result } = renderHook(() => useCancelFlow(makeInvestment()));
    await act(async () => jest.advanceTimersByTime(13 * 60_000));
    expect(result.current).toMatchObject({ canCancel: false, msLeft: 0 });
  });

  it("shows the error, and an unsure one says retrying is safe", async () => {
    const { result } = renderHook(() => useCancelFlow(makeInvestment()));
    jest.mocked(actions.cancelInvestment).mockResolvedValueOnce(fail("cancel_window_passed", "Can no longer be cancelled."));
    await act(() => result.current.confirmCancel());
    expect(result.current.error).toBe("Can no longer be cancelled.");
    jest.mocked(actions.cancelInvestment).mockResolvedValueOnce(fail("network_error", "Offline."));
    await act(() => result.current.confirmCancel());
    expect(result.current.error).toMatch(/won't be cancelled twice/);
    act(() => result.current.askCancel());
    expect(result.current.error).toBeNull();
  });
});

describe("useCancelFlow after a refresh", () => {
  it("shows the newer investment the server sent", () => {
    let inv = makeInvestment();
    const view = renderHook(() => useCancelFlow(inv));
    inv = makeInvestment({ status: "paid_out" });
    view.rerender();
    expect(view.result.current.investment.status).toBe("paid_out");
  });
});
