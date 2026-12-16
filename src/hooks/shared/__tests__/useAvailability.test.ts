/** @jest-environment jsdom */
import { AVAILABILITY_DELAY_MS, useAvailability } from "@/hooks/shared/useAvailability";
import { act, renderHook } from "@/test/render-hook";
import type { ActionResult, Availability } from "@/types/shared";

type Check = (value: string) => Promise<ActionResult<Availability>>;

const free: ActionResult<Availability> = { ok: true, data: { available: true, message: null } };
const used: ActionResult<Availability> = { ok: true, data: { available: false, message: "That username is taken." } };

const pause = () => act(async () => void (await jest.advanceTimersByTimeAsync(AVAILABILITY_DELAY_MS)));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe("useAvailability", () => {
  it("asks only after typing pauses, about the latest value", async () => {
    const check = jest.fn<ReturnType<Check>, Parameters<Check>>().mockResolvedValue(used);
    let value: string | null = null;
    const { result, rerender } = renderHook(() => useAvailability(value, check));
    expect(result.current).toEqual({ status: "idle" });

    value = "ami";
    rerender();
    value = "amina";
    rerender();
    expect(result.current).toEqual({ status: "checking" });
    expect(check).not.toHaveBeenCalled();

    await pause();
    expect(check.mock.calls).toEqual([["amina"]]);
    expect(result.current).toEqual({ status: "taken", message: "That username is taken." });
  });

  it("drops a late answer about an earlier value", async () => {
    let answerFirst: (r: ActionResult<Availability>) => void = () => {};
    const check = jest
      .fn<ReturnType<Check>, Parameters<Check>>()
      .mockImplementationOnce(() => new Promise((resolve) => (answerFirst = resolve)))
      .mockResolvedValue(free);
    let value = "amina";
    const { result, rerender } = renderHook(() => useAvailability(value, check));
    await pause();

    value = "amina_r";
    rerender();
    await pause();
    await act(async () => answerFirst(used));
    expect(result.current).toEqual({ status: "available" });
  });

  it("stays quiet when the check fails", async () => {
    const check = jest.fn<ReturnType<Check>, Parameters<Check>>().mockResolvedValue({ ok: false, error: { code: "network", message: "Offline." } });
    const { result } = renderHook(() => useAvailability("amina", check));
    await pause();
    expect(result.current).toEqual({ status: "idle" });
  });
});
