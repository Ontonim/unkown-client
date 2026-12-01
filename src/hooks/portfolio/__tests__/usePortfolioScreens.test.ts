/** @jest-environment jsdom */
import * as invest from "@/actions/invest/invest";
import * as portfolio from "@/actions/portfolio/portfolio";
import {
  RENEW_UNSURE_MESSAGE,
  useAutoRenewSwitch,
  useInvestmentPage,
  useInvestmentPhase,
  usePortfolioList,
} from "@/hooks/portfolio/usePortfolioScreens";
import { RECHECK_EVERY_MS } from "@/lib/portfolio/portfolio";
import { makeInvestment } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";
import type { Investment } from "@/types/investment";

const router = { push: jest.fn(), replace: jest.fn(), refresh: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));
jest.mock("@/actions/invest/invest", () => ({
  cancelInvestment: jest.fn(),
  loadEstimate: jest.fn(),
  setAutoRenew: jest.fn(),
  startInvestment: jest.fn(),
}));
jest.mock("@/actions/portfolio/portfolio", () => ({ loadInvestments: jest.fn() }));

const fail = (code: string, message: string) => ({ ok: false as const, error: { code, message } });
const ENDS = Date.parse("2026-11-30T15:17:00.000Z");
const events = [
  { type: "invested" as const, at: "2026-11-29T15:17:00.000Z" },
  { type: "started" as const, at: "2026-11-29T15:17:01.000Z" },
];

beforeEach(() => jest.clearAllMocks());

describe("usePortfolioList", () => {
  it("shows the new first page after a refresh", async () => {
    let initial = { data: [makeInvestment({ id: "a" })], nextCursor: "c2" as string | null };
    const { result, rerender } = renderHook(() => usePortfolioList("active", initial));
    jest.mocked(portfolio.loadInvestments).mockResolvedValueOnce({ ok: true, data: { data: [makeInvestment({ id: "b" })], nextCursor: null } });
    await act(() => result.current.more());
    expect(result.current.items.map((i) => i.id)).toEqual(["a", "b"]);

    initial = { data: [makeInvestment({ id: "z" })], nextCursor: "c9" };
    rerender();
    expect(result.current.items.map((i) => i.id)).toEqual(["z"]);
    expect(result.current.cursor).toBe("c9");
  });

  it("loads more and changes the tab in the URL", async () => {
    const { result } = renderHook(() => usePortfolioList("active", { data: [makeInvestment({ id: "a" })], nextCursor: "c2" }));
    jest.mocked(portfolio.loadInvestments).mockResolvedValueOnce(fail("network_error", "Offline."));
    await act(() => result.current.more());
    expect(result.current.error).toBe("Offline.");

    jest.mocked(portfolio.loadInvestments).mockResolvedValueOnce({ ok: true, data: { data: [makeInvestment({ id: "b" })], nextCursor: null } });
    await act(() => result.current.more());
    expect(portfolio.loadInvestments).toHaveBeenLastCalledWith("active", "c2");
    expect(result.current.items.map((i) => i.id)).toEqual(["a", "b"]);
    expect(result.current).toMatchObject({ cursor: null, error: null });
    await act(() => result.current.more());
    expect(portfolio.loadInvestments).toHaveBeenCalledTimes(2);

    act(() => result.current.showFilter("completed"));
    expect(router.replace).toHaveBeenLastCalledWith("/app/portfolio?status=completed", { scroll: false });
    act(() => result.current.showFilter("active"));
    expect(router.replace).toHaveBeenLastCalledWith("/app/portfolio", { scroll: false });
  });
});

describe("useAutoRenewSwitch", () => {
  it("moves at once, keeps what the API says, and moves back on an error", async () => {
    const { result } = renderHook(() => useAutoRenewSwitch(makeInvestment({ autoRenew: true })));
    expect(result.current).toMatchObject({ on: true, canChange: true });

    jest.mocked(invest.setAutoRenew).mockResolvedValueOnce({ ok: true, data: makeInvestment({ autoRenew: false }) });
    await act(() => result.current.toggle(false));
    expect(invest.setAutoRenew).toHaveBeenLastCalledWith("inv_8f2c", false);
    expect(result.current).toMatchObject({ on: false, error: null });

    jest.mocked(invest.setAutoRenew).mockResolvedValueOnce(fail("validation_failed", "This investment has ended."));
    await act(() => result.current.toggle(true));
    expect(result.current).toMatchObject({ on: false, error: "This investment has ended." });

    jest.mocked(invest.setAutoRenew).mockResolvedValueOnce(fail("timeout", "Timed out."));
    await act(() => result.current.toggle(true));
    expect(result.current).toMatchObject({ on: false, error: RENEW_UNSURE_MESSAGE });
  });

  it("follows a refreshed investment, and can't change once it has ended", () => {
    let inv: Investment = makeInvestment({ autoRenew: false });
    const view = renderHook(() => useAutoRenewSwitch(inv));
    inv = makeInvestment({ autoRenew: true });
    view.rerender();
    expect(view.result.current.on).toBe(true);

    expect(renderHook(() => useAutoRenewSwitch(makeInvestment({ status: "calculating" }))).result.current.canChange).toBe(true);
    expect(renderHook(() => useAutoRenewSwitch(makeInvestment({ status: "paid_out" }))).result.current.canChange).toBe(false);
  });
});

describe("useInvestmentPage", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(ENDS - 60_000);
  });
  afterEach(() => jest.useRealTimers());

  it("counts down with the return still to come, then asks the server again after it ends", async () => {
    const { result, unmount } = renderHook(() => useInvestmentPage(makeInvestment(), events));
    expect(result.current.phase).toBe("counting");
    expect(result.current.steps?.map((s) => s.label)).toEqual(["Invested", "Started", "Returns"]);

    await act(async () => jest.advanceTimersByTime(61_000));
    expect(result.current.phase).toBe("calculating");
    expect(router.refresh).not.toHaveBeenCalled();
    await act(async () => jest.advanceTimersByTime(1_000));
    expect(router.refresh).toHaveBeenCalledTimes(1);
    await act(async () => jest.advanceTimersByTime(RECHECK_EVERY_MS));
    expect(router.refresh).toHaveBeenCalledTimes(2);

    unmount();
    jest.advanceTimersByTime(RECHECK_EVERY_MS * 3);
    expect(router.refresh).toHaveBeenCalledTimes(2);
  });

  it("shows a newer investment after a refresh and stops asking once it is paid", async () => {
    let inv = makeInvestment({ status: "calculating" });
    const view = renderHook(() => useInvestmentPage(inv, null));
    expect(view.result.current.steps).toBeNull();

    inv = makeInvestment({
      status: "paid_out",
      result: { payoutCents: 101_990, profitCents: 2_000, transactionFeeCents: 10, endUnitValue: 122.4, paidOutAt: "2026-11-30T15:17:04.000Z" },
    });
    view.rerender();
    expect(view.result.current.investment.status).toBe("paid_out");
    await act(async () => jest.advanceTimersByTime(0));
    expect(view.result.current.phase).toBe("paid_out");
    await act(async () => jest.advanceTimersByTime(RECHECK_EVERY_MS * 2));
    expect(router.refresh).not.toHaveBeenCalled();
  });
});

describe("useInvestmentPhase", () => {
  it("starts from the server's status, then follows the clock", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(ENDS + 1_000);
    const { result } = renderHook(() => useInvestmentPhase(makeInvestment()));
    await act(async () => jest.advanceTimersByTime(0));
    expect(result.current).toBe("calculating");
    jest.useRealTimers();
  });
});
