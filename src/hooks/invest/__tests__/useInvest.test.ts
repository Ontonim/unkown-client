/** @jest-environment jsdom */
import * as actions from "@/actions/invest/invest";
import { useAutoRenew, useCancelInvestment, useEstimate, useStartInvestment } from "@/hooks/invest/useInvest";
import { useCountdown } from "@/hooks/shared/useCountdown";
import { makeInvestEstimate, makeInvestment } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/invest/invest", () => ({
  cancelInvestment: jest.fn(),
  loadEstimate: jest.fn(),
  setAutoRenew: jest.fn(),
  startInvestment: jest.fn(),
}));

const KEY = "7f1c9a52-3d4e-4b8a-9c11-2f6e5d4c3b2a";

describe("invest API hooks", () => {
  it("pass each call through to its server action", async () => {
    jest.mocked(actions.loadEstimate).mockResolvedValue({ ok: true, data: makeInvestEstimate() });
    jest.mocked(actions.startInvestment).mockResolvedValue({ ok: true, data: makeInvestment() });
    jest.mocked(actions.cancelInvestment).mockResolvedValue({ ok: true, data: makeInvestment({ status: "cancelled" }) });
    jest.mocked(actions.setAutoRenew).mockResolvedValue({ ok: true, data: makeInvestment({ autoRenew: false }) });

    const estimate = renderHook(() => useEstimate());
    await act(() => estimate.result.current.estimate("tea", "high_risk", 1, 100_000));
    expect(actions.loadEstimate).toHaveBeenCalledWith("tea", "high_risk", 1, 100_000);

    const start = renderHook(() => useStartInvestment());
    const input = { productSlug: "tea", plan: "high_risk" as const, lockDays: 1, amountCents: 100_000, autoRenew: false, acceptedRisk: true as const };
    await act(() => start.result.current.invest(input, KEY));
    expect(actions.startInvestment).toHaveBeenCalledWith(input, KEY);

    const cancel = renderHook(() => useCancelInvestment());
    await act(() => cancel.result.current.cancel("inv_8f2c", KEY));
    expect(actions.cancelInvestment).toHaveBeenCalledWith("inv_8f2c", KEY);

    const renew = renderHook(() => useAutoRenew());
    await act(() => renew.result.current.setAutoRenew("inv_8f2c", false));
    expect(actions.setAutoRenew).toHaveBeenCalledWith("inv_8f2c", false);
    expect(renew.result.current.pending).toBe(false);
  });
});

describe("useCountdown", () => {
  afterEach(() => jest.useRealTimers());

  it("ticks down every second and stops at 0", async () => {
    jest.useFakeTimers();
    jest.setSystemTime(Date.parse("2026-12-01T10:00:00.000Z"));
    const { result } = renderHook(() => useCountdown("2026-12-01T10:00:02.000Z"));
    await act(async () => jest.advanceTimersByTime(0));
    expect(result.current).toBe(2_000);
    await act(async () => jest.advanceTimersByTime(1_000));
    expect(result.current).toBe(1_000);
    await act(async () => jest.advanceTimersByTime(5_000));
    expect(result.current).toBe(0);
  });
});
