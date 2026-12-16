/** @jest-environment jsdom */
import * as actions from "@/actions/invest/invest";
import { RISK_BOX_ID, UNSURE_MESSAGE } from "@/hooks/invest/useInvestScreens";
import { parseRoundDraft, useRoundInvestFlow, useRoundPhases } from "@/hooks/invest/useRoundInvest";
import { makeInvestment, makeRoundInfo, makeRoundProduct, makeSlotRound, makeWalletSummary } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

const router = { push: jest.fn(), replace: jest.fn(), refresh: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router, useSearchParams: () => new URLSearchParams() }));
jest.mock("@/actions/invest/invest", () => ({
  cancelInvestment: jest.fn(),
  loadEstimate: jest.fn(),
  setAutoRenew: jest.fn(),
  startInvestment: jest.fn(),
  startRoundInvestment: jest.fn(),
}));

const low = makeRoundInfo();
const high = makeSlotRound();
const lowProduct = makeRoundProduct(low);
const highProduct = makeRoundProduct(high);
const rich = makeWalletSummary({ availableCents: 1_000_000 });
const submitEvent = () => ({ preventDefault: jest.fn() }) as never;
const fail = (code: string, message: string, extra: Record<string, unknown> = {}) => ({ ok: false as const, error: { code, message, ...extra } });
const done = makeInvestment({ autoRenew: false, round: { slotHours: null, returnPercent: 6.5, resultAt: "2026-12-31T00:00:00.000Z", reason: null } });

beforeEach(() => {
  jest.clearAllMocks();
  window.scrollTo = jest.fn() as never;
});

async function atReview(product = lowProduct, round = low, amount = "1000", slot?: number) {
  const view = renderHook(() => useRoundInvestFlow(product, round, rich));
  if (slot) act(() => view.result.current.pickSlot(slot));
  act(() => view.result.current.setAmountText(amount));
  await act(async () => view.result.current.review(submitEvent()));
  expect(view.result.current.stage).toEqual({ name: "review", amountCents: Number(amount) * 100 });
  return view;
}

describe("useRoundInvestFlow: the form", () => {
  it("works out Low risk's range back (7%–10%), and nothing for a bad amount", () => {
    const { result } = renderHook(() => useRoundInvestFlow(lowProduct, low, rich));
    expect(result.current).toMatchObject({ high: false, slot: null, payoutRange: null, amountHint: null });
    act(() => result.current.setAmountText("$1,000"));
    expect(result.current).toMatchObject({ amountText: "1,000", amountCents: 100_000, payoutRange: { minCents: 107_000, maxCents: 110_000 } });
    act(() => result.current.setAmountText("10"));
    expect(result.current).toMatchObject({ amountCents: null, payoutRange: null, amountHint: "The smallest investment is $50.00" });
    const noRange = makeRoundInfo({ returnRange: null });
    const bare = renderHook(() => useRoundInvestFlow(makeRoundProduct(noRange), noRange, rich));
    act(() => bare.result.current.setAmountText("1000"));
    expect(bare.result.current.payoutRange).toBeNull();
  });

  it("never works out a High risk result, and picks the only slot by itself", () => {
    const { result } = renderHook(() => useRoundInvestFlow(highProduct, high, rich));
    act(() => result.current.setAmountText("1000"));
    expect(result.current).toMatchObject({ high: true, slot: null, payoutRange: null });
    act(() => result.current.pickSlot(4));
    expect(result.current.payoutRange).toEqual({ minCents: 50_000, maxCents: 150_000 });
    const one = makeSlotRound({ slotHours: [4] });
    expect(renderHook(() => useRoundInvestFlow(makeRoundProduct(one), one, rich)).result.current.slot).toBe(4);
  });

  it("asks for a slot, then an amount, before the review", async () => {
    const { result } = renderHook(() => useRoundInvestFlow(highProduct, high, rich));
    await act(async () => result.current.review(submitEvent()));
    expect(result.current.fields).toEqual({ slot: "Choose a slot." });
    act(() => result.current.pickSlot(8));
    await act(async () => result.current.review(submitEvent()));
    expect(result.current.fields).toEqual({ amount: "Enter an amount, for example 250.00" });
  });

  it("goes to Deposit with the difference when the wallet is short", async () => {
    const { result } = renderHook(() => useRoundInvestFlow(lowProduct, low, makeWalletSummary({ availableCents: 20_000 })));
    act(() => result.current.setAmountText("500"));
    expect(result.current.needCents).toBe(30_000);
    await act(async () => result.current.review(submitEvent()));
    expect(router.push).toHaveBeenCalledWith(expect.stringContaining("/app/wallet/deposit"));
    expect(result.current.stage.name).toBe("form");
  });

  it("keeps the amount and slot for when the investor comes back from Deposit", async () => {
    window.sessionStorage.clear();
    const first = renderHook(() => useRoundInvestFlow(highProduct, high, makeWalletSummary({ availableCents: 0 })));
    act(() => first.result.current.pickSlot(8));
    act(() => first.result.current.setAmountText("100"));
    await act(async () => first.result.current.review(submitEvent()));
    first.unmount();
    const again = renderHook(() => useRoundInvestFlow(highProduct, high, makeWalletSummary({ availableCents: 0 })));
    expect(again.result.current.amountText).toBe("100");
    expect(again.result.current.slot).toBe(8);
  });
});

describe("useRoundInvestFlow: the review", () => {
  it("shows what comes back, and asks for the risk box first", async () => {
    const view = await atReview();
    expect(view.result.current.reviewPayoutRange).toEqual({ minCents: 107_000, maxCents: 110_000 });
    const focus = jest.fn();
    jest.spyOn(document, "getElementById").mockReturnValueOnce({ focus } as never);
    await act(() => view.result.current.confirm());
    expect(view.result.current.fields).toEqual({ acceptedRisk: "Tick this to continue" });
    expect(document.getElementById).toHaveBeenCalledWith(RISK_BOX_ID);
    expect(focus).toHaveBeenCalled();
    act(() => view.result.current.setAcceptedRisk(true));
    expect(view.result.current.fields).toEqual({});
  });

  it("invests a Low risk round with no slot, then shows it done", async () => {
    const view = await atReview();
    jest.mocked(actions.startRoundInvestment).mockResolvedValueOnce({ ok: true, data: done });
    act(() => view.result.current.setAcceptedRisk(true));
    await act(() => view.result.current.confirm());
    expect(actions.startRoundInvestment).toHaveBeenCalledWith(
      { productSlug: lowProduct.slug, plan: "low_risk", slotHours: null, amountCents: 100_000, acceptedRisk: true },
      expect.any(String),
    );
    expect(view.result.current.stage).toEqual({ name: "done", investment: done });
    expect(router.refresh).toHaveBeenCalled();
  });

  it("sends the chosen slot for High risk", async () => {
    const view = await atReview(highProduct, high, "200", 8);
    expect(view.result.current.reviewPayoutRange).toEqual({ minCents: 0, maxCents: 40_000 });
    jest.mocked(actions.startRoundInvestment).mockResolvedValueOnce({ ok: true, data: done });
    act(() => view.result.current.setAcceptedRisk(true));
    await act(() => view.result.current.confirm());
    expect(jest.mocked(actions.startRoundInvestment).mock.calls[0][0]).toMatchObject({ plan: "high_risk", slotHours: 8, amountCents: 20_000 });
  });

  it("goes back to the form", async () => {
    const view = await atReview();
    act(() => view.result.current.backToForm());
    expect(view.result.current.stage.name).toBe("form");
    await act(() => view.result.current.confirm());
    expect(actions.startRoundInvestment).not.toHaveBeenCalled();
  });

  const confirmWith = async (result: unknown) => {
    const view = await atReview();
    jest.mocked(actions.startRoundInvestment).mockResolvedValueOnce(result as never);
    act(() => view.result.current.setAcceptedRisk(true));
    await act(() => view.result.current.confirm());
    return view.result.current;
  };

  it("sends an unchecked investor to the identity check", async () => {
    await confirmWith(fail("kyc_required", "x"));
    expect(router.push).toHaveBeenCalledWith(expect.stringContaining("/app/account/identity"));
  });

  it("closes when the round closed or filled up", async () => {
    expect((await confirmWith(fail("campaign_closed", "Closed.")) ).stage).toEqual({ name: "closed", message: "Closed." });
    expect((await confirmWith(fail("not_enough_space", "x", { spaceLeftCents: 100 }))).stage).toEqual({
      name: "closed",
      message: "This round just filled up. Your money is still in your wallet.",
    });
    expect((await confirmWith(fail("not_enough_space", "x"))).stage.name).toBe("closed");
  });

  it("offers the space that is left", async () => {
    const after = await confirmWith(fail("not_enough_space", "x", { spaceLeftCents: 60_000 }));
    expect(after.stage).toEqual({ name: "review", amountCents: 60_000 });
    expect(after.amountText).toBe("600.00");
    expect(after.notice).toContain("Only $600.00 of space is left");
  });

  it("goes back to the form for amount, slot and balance problems", async () => {
    expect((await confirmWith(fail("below_minimum", "Too small", { fields: { amount: "At least $50" } }))).fields).toEqual({ amount: "At least $50" });
    expect((await confirmWith(fail("validation_failed", "x", { fields: { slotHours: "Choose a slot." } }))).fields).toEqual({ slot: "Choose a slot." });
    const broke = await confirmWith(fail("insufficient_funds", "Not enough."));
    expect(broke).toMatchObject({ stage: { name: "form" }, error: "Not enough." });
    expect(router.refresh).toHaveBeenCalled();
  });

  it("keeps the review and the same key when nobody knows if it went through", async () => {
    const after = await confirmWith(fail("network_error", "x"));
    expect(after).toMatchObject({ stage: { name: "review" }, error: UNSURE_MESSAGE, unsure: true });
    expect((await confirmWith(fail("forbidden", "No."))).error).toBe("No.");
  });
});

describe("useRoundPhases", () => {
  it("gives the steps once the page has the time", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-12-10T00:00:00Z"));
    const { result } = renderHook(() => useRoundPhases(low, lowProduct.campaign));
    expect(result.current?.map((p) => p.state)).toEqual(["now", "next", "next", "next"]);
    jest.useRealTimers();
  });
});

describe("parseRoundDraft", () => {
  it("reads a saved draft and drops anything else", () => {
    expect(parseRoundDraft('{"slot":8,"amountText":"100"}')).toEqual({ slot: 8, amountText: "100" });
    expect(parseRoundDraft('{"slot":null,"amountText":"25.50"}')).toEqual({ slot: null, amountText: "25.50" });
    expect(parseRoundDraft('{"amountText":"<b>"}')).toBeNull();
    expect(parseRoundDraft("not json")).toBeNull();
    expect(parseRoundDraft(null)).toBeNull();
  });
});
