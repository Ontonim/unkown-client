/** @jest-environment jsdom */
import * as actions from "@/actions/browse/browse";
import {
  useDocuments,
  useExplore,
  useQuestionForm,
  useSalesPanel,
  useUnitValueChart,
  useUpdatesList,
  useWatchToggle,
  useWatchlist,
} from "@/hooks/browse/useBrowseScreens";
import { makeProductSummary } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

const router = { push: jest.fn(), replace: jest.fn(), refresh: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => "/app/explore" }));
jest.mock("@/actions/browse/browse", () => ({
  askQuestion: jest.fn(),
  loadMoreProducts: jest.fn(),
  loadMoreWatchlist: jest.fn(),
  loadQuestions: jest.fn(),
  loadSales: jest.fn(),
  loadUnitValue: jest.fn(),
  loadUpdates: jest.fn(),
  openDocument: jest.fn(),
  setWatched: jest.fn(),
}));

// The chart library, as far as the hook uses it. Virtual: Jest can't resolve its ESM-only entry.
const mockChart = {
  crosshair: null as null | ((param: { seriesData: Map<unknown, unknown> }) => void),
  series: { setData: jest.fn() },
  fit: jest.fn(),
  remove: jest.fn(),
};
jest.mock("lightweight-charts", () => ({
  ColorType: { Solid: "solid" },
  CandlestickSeries: "candles",
  createChart: jest.fn(() => ({
    addSeries: () => mockChart.series,
    subscribeCrosshairMove: (fn: typeof mockChart.crosshair) => {
      mockChart.crosshair = fn;
    },
    timeScale: () => ({ fitContent: mockChart.fit }),
    remove: mockChart.remove,
  })),
}), { virtual: true });

const submitEvent = () => ({ preventDefault: jest.fn() }) as never;
const fail = (message: string, fields?: Record<string, string>) => ({ ok: false as const, error: { code: "x", message, fields } });
const flush = () => act(async () => {});

beforeEach(() => jest.clearAllMocks());

describe("useExplore", () => {
  const initial = { data: [makeProductSummary({ slug: "a" })], nextCursor: "c2", facets: { categories: [], countries: [] } };

  it("searches and filters through the URL", () => {
    const { result } = renderHook(() => useExplore(initial as never, { plan: "low_risk" }));
    act(() => result.current.setSearch("  tea "));
    act(() => result.current.onSearch(submitEvent()));
    expect(router.replace).toHaveBeenLastCalledWith("/app/explore?q=tea&plan=low_risk", { scroll: false });
    act(() => result.current.setSearch(" "));
    act(() => result.current.onSearch(submitEvent()));
    expect(router.replace).toHaveBeenLastCalledWith("/app/explore?plan=low_risk", { scroll: false });

    act(() => result.current.go({ country: "BD" }));
    expect(router.replace).toHaveBeenLastCalledWith("/app/explore?country=BD", { scroll: false });
  });

  it("loads more, and says when it can't", async () => {
    jest.mocked(actions.loadMoreProducts).mockResolvedValueOnce({ ok: true, data: { data: [makeProductSummary({ slug: "b" })], nextCursor: null } });
    const { result } = renderHook(() => useExplore(initial as never, {}));
    await act(() => result.current.onMore());
    expect(result.current.products.map((p) => p.slug)).toEqual(["a", "b"]);
    expect(result.current.cursor).toBeNull();
    await act(() => result.current.onMore());
    expect(actions.loadMoreProducts).toHaveBeenCalledTimes(1);

    const again = renderHook(() => useExplore(initial as never, {}));
    jest.mocked(actions.loadMoreProducts).mockResolvedValueOnce(fail("Offline."));
    await act(() => again.result.current.onMore());
    expect(again.result.current.moreError).toBe("Offline.");
  });
});

describe("useDocuments", () => {
  it("opens a document's link, or shows why not", async () => {
    const assign = jest.fn();
    Object.defineProperty(window, "location", { value: { assign }, configurable: true });
    const { result } = renderHook(() => useDocuments("tea"));
    jest.mocked(actions.openDocument).mockResolvedValueOnce({ ok: true, data: { url: "https://files.example/doc", expiresAt: "" } } as never);
    await act(() => result.current.openDoc("d1"));
    expect(actions.openDocument).toHaveBeenCalledWith("tea", "d1");
    expect(assign).toHaveBeenCalledWith("https://files.example/doc");
    jest.mocked(actions.openDocument).mockResolvedValueOnce(fail("Expired."));
    await act(() => result.current.openDoc("d1"));
    expect(result.current).toMatchObject({ busy: null, error: "Expired." });
  });
});

describe("useSalesPanel", () => {
  it("loads the first range when the tab opens and picks the latest bar", async () => {
    const series = { range: "30D", currency: "USD", interval: "1d", points: [{}, {}, {}] };
    jest.mocked(actions.loadSales).mockResolvedValue({ ok: true, data: series } as never);
    const { result } = renderHook(() => useSalesPanel("tea"));
    await flush();
    expect(actions.loadSales).toHaveBeenCalledWith("tea", "30D");
    expect(result.current.picked).toBe(2);
    act(() => result.current.setPicked(0));
    expect(result.current.picked).toBe(0);

    jest.mocked(actions.loadSales).mockResolvedValueOnce(fail("No data."));
    await act(() => result.current.fetchRange("6M"));
    expect(result.current).toMatchObject({ range: "6M", error: "No data." });
  });
});

describe("useWatchToggle", () => {
  it("changes at once and goes back if the API says no", async () => {
    const { result } = renderHook(() => useWatchToggle("tea", false));
    jest.mocked(actions.setWatched).mockResolvedValueOnce({ ok: true, data: { watched: true } });
    await act(() => result.current.toggle());
    expect(result.current).toMatchObject({ on: true, failed: false });
    jest.mocked(actions.setWatched).mockResolvedValueOnce(fail("No."));
    await act(() => result.current.toggle());
    expect(result.current).toMatchObject({ on: true, failed: true });
  });
});

describe("paged lists", () => {
  it("loads updates when opened, then more, and retries after an error", async () => {
    jest.mocked(actions.loadUpdates)
      .mockResolvedValueOnce({ ok: true, data: { data: [{ id: "u1" }], nextCursor: "c2" } } as never)
      .mockResolvedValueOnce({ ok: true, data: { data: [{ id: "u2" }], nextCursor: null } } as never)
      .mockResolvedValueOnce(fail("Offline."));
    const { result } = renderHook(() => useUpdatesList("tea"));
    await flush();
    expect(result.current.items).toEqual([{ id: "u1" }]);
    await act(() => result.current.more());
    expect(actions.loadUpdates).toHaveBeenLastCalledWith("tea", "c2");
    expect(result.current.items).toHaveLength(2);
    await act(() => result.current.retry());
    expect(result.current.error).toBe("Offline.");
  });

  it("asks a question and puts it at the top", async () => {
    jest.mocked(actions.loadQuestions).mockResolvedValue({ ok: true, data: { data: [{ id: "q1" }], nextCursor: null } } as never);
    const { result } = renderHook(() => useQuestionForm("tea"));
    await flush();

    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.fieldError).toMatch(/10 characters/);

    act(() => result.current.setBody("Where is it packed?"));
    jest.mocked(actions.askQuestion).mockResolvedValueOnce(fail("Check it.", { body: "Too long." }));
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current).toMatchObject({ fieldError: "Too long.", formError: null });

    jest.mocked(actions.askQuestion).mockResolvedValueOnce(fail("Finish KYC."));
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.formError).toBe("Finish KYC.");

    jest.mocked(actions.askQuestion).mockResolvedValueOnce({ ok: true, data: { id: "q2" } } as never);
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current).toMatchObject({ sent: true, body: "" });
    expect(result.current.list.items).toEqual([{ id: "q2" }, { id: "q1" }]);
  });
});

describe("useUnitValueChart", () => {
  const candle = { t: "2026-11-30T00:00:00.000Z", o: 1, h: 2, l: 0.5, c: 1.5 };
  // The chart reads its axis in UTC, so candles move six hours to read in Bangladesh time.
  const time = Date.parse(candle.t) / 1000 + 6 * 60 * 60;
  const initial = { range: "1M", interval: "1d", candles: [candle], updatedAt: "" } as never;

  it("builds the chart, draws the candles, reports the one picked, and changes range", async () => {
    const { result, unmount } = renderHook(() => {
      const hook = useUnitValueChart("tea", initial);
      hook.box.current = document.createElement("div");
      return hook;
    });
    await flush();
    expect(mockChart.series.setData).toHaveBeenCalledWith([{ time, open: 1, high: 2, low: 0.5, close: 1.5 }]);
    expect(mockChart.fit).toHaveBeenCalled();

    act(() => mockChart.crosshair!({ seriesData: new Map([[mockChart.series, { time, open: 1, high: 2, low: 0.5, close: 1.5 }]]) }));
    expect(result.current.picked).toEqual({ ...candle });
    act(() => mockChart.crosshair!({ seriesData: new Map() }));
    expect(result.current.picked).toBeNull();

    jest.mocked(actions.loadUnitValue).mockResolvedValueOnce({ ok: true, data: { ...(initial as object), range: "7D", candles: [] } } as never);
    await act(() => result.current.pick("7D"));
    expect(result.current).toMatchObject({ range: "7D", error: null });
    jest.mocked(actions.loadUnitValue).mockResolvedValueOnce(fail("No data."));
    await act(() => result.current.pick("ALL"));
    expect(result.current.error).toBe("No data.");

    unmount();
    expect(mockChart.remove).toHaveBeenCalled();
  });

  it("says the chart didn't load without data, and skips building once unmounted", async () => {
    const { result, unmount } = renderHook(() => useUnitValueChart("tea", null));
    expect(result.current).toMatchObject({ range: "1M", error: "The chart didn't load." });
    unmount();
    await flush();
  });
});

describe("useWatchlist", () => {
  it("adds the next page, keeps the list when a page fails, and stops at the end", async () => {
    const { result } = renderHook(() => useWatchlist({ data: [makeProductSummary({ slug: "a" })], nextCursor: "c2" }));

    jest.mocked(actions.loadMoreWatchlist).mockResolvedValueOnce({ ok: false, error: { code: "network_error", message: "Offline." } });
    await act(() => result.current.onMore());
    expect(result.current).toMatchObject({ moreError: "Offline.", cursor: "c2" });

    jest.mocked(actions.loadMoreWatchlist).mockResolvedValueOnce({ ok: true, data: { data: [makeProductSummary({ slug: "b" })], nextCursor: null } });
    await act(() => result.current.onMore());
    expect(actions.loadMoreWatchlist).toHaveBeenLastCalledWith("c2");
    expect(result.current.products.map((p) => p.slug)).toEqual(["a", "b"]);
    expect(result.current).toMatchObject({ moreError: null, cursor: null });

    await act(() => result.current.onMore());
    expect(actions.loadMoreWatchlist).toHaveBeenCalledTimes(2);
  });
});
