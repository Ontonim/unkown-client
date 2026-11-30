/** @jest-environment jsdom */
import { getLiveSnapshot } from "@/actions/public/live";
import { useLiveFeed } from "@/hooks/landing/useLiveFeed";
import { act, renderHook } from "@/test/render-hook";
import type { LiveSnapshot } from "@/types/live";

jest.mock("@/actions/public/live", () => ({ getLiveSnapshot: jest.fn() }));
const mockedGet = jest.mocked(getLiveSnapshot);

const live = (over: Partial<LiveSnapshot> = {}): LiveSnapshot => ({
  sample: false,
  updatedAt: 1,
  committedToday: 5_000,
  investorsToday: 4,
  series: [100, 200],
  events: [],
  ...over,
});

/** Lets the hook's pending promises settle. */
const flush = () => act(async () => {});

describe("useLiveFeed", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockedGet.mockReset();
  });
  afterEach(() => jest.useRealTimers());

  it("starts in a loading state with no figures", () => {
    mockedGet.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useLiveFeed());
    expect(result.current).toMatchObject({ loading: true, committedToday: 0, events: [] });
  });

  it("shows the API's snapshot and polls every 10 seconds", async () => {
    mockedGet.mockResolvedValue({ ok: true, data: live() });
    const { result } = renderHook(() => useLiveFeed());
    await flush();
    expect(result.current).toEqual(live());

    mockedGet.mockResolvedValue({ ok: true, data: live({ committedToday: 9_000 }) });
    await act(async () => {
      jest.advanceTimersByTime(10_000);
    });
    expect(mockedGet).toHaveBeenCalledTimes(2);
    expect(result.current.committedToday).toBe(9_000);
  });

  it("runs the labelled simulation when no API is connected", async () => {
    mockedGet.mockResolvedValue({ ok: true, data: null });
    const { result } = renderHook(() => useLiveFeed());
    await flush();
    expect(result.current.sample).toBe(true);
    expect(result.current.loading).toBeUndefined();

    const before = result.current.updatedAt;
    act(() => {
      jest.advanceTimersByTime(2_000);
    });
    expect(result.current.updatedAt).not.toBe(before);
    expect(mockedGet).toHaveBeenCalledTimes(1);
  });

  it("stops polling on unmount", async () => {
    mockedGet.mockResolvedValue({ ok: true, data: live() });
    const { unmount } = renderHook(() => useLiveFeed());
    await flush();
    unmount();

    await act(async () => {
      jest.advanceTimersByTime(60_000);
    });
    expect(mockedGet).toHaveBeenCalledTimes(1);
  });

  it("stops the simulation on unmount", async () => {
    mockedGet.mockResolvedValue({ ok: true, data: null });
    const clear = jest.spyOn(window, "clearInterval");
    const { unmount } = renderHook(() => useLiveFeed());
    await flush();
    unmount();
    expect(clear).toHaveBeenCalledTimes(1);
  });
});
