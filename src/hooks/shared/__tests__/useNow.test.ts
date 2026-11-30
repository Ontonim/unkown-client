/** @jest-environment jsdom */
import { useNow } from "@/hooks/shared/useNow";
import { act, renderHook } from "@/test/render-hook";

describe("useNow", () => {
  beforeEach(() => jest.useFakeTimers().setSystemTime(new Date("2026-01-01T00:00:00.000Z")));
  afterEach(() => jest.useRealTimers());

  it("gives the current time after mount and ticks on the interval", () => {
    const { result } = renderHook(() => useNow(1_000));
    expect(result.current).toBe(Date.parse("2026-01-01T00:00:00.000Z"));

    act(() => {
      jest.advanceTimersByTime(3_000);
    });
    expect(result.current).toBe(Date.parse("2026-01-01T00:00:03.000Z"));
  });

  it("stops ticking after unmount", () => {
    const { unmount } = renderHook(() => useNow(1_000));
    unmount();
    expect(jest.getTimerCount()).toBe(0);
  });
});
