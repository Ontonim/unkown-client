"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { IChartApi, ISeriesApi, UTCTimestamp } from "lightweight-charts";
import { loadProduct, loadUnitValue } from "@/actions/browse/browse";
import { useLive } from "@/hooks/shared/useLive";
import {
  useAskQuestion,
  useLoadMoreProducts,
  useLoadMoreWatchlist,
  useOpenDocument,
  useQuestions,
  useSales,
  useUnitValue,
  useUpdates,
  useWatch,
} from "@/hooks/browse/useBrowse";
import { toSearch } from "@/lib/browse/query";
import { CHART_SHIFT_S } from "@/lib/utils/time";
import type {
  Candle,
  Page,
  ProductList,
  ProductQuery,
  ProductSummary,
  ProductUpdate,
  Question,
  SalesRange,
  SalesSeries,
  ProductDetail,
  UnitValueRange,
  UnitValueSeries,
} from "@/types/browse";
import type { ActionResult } from "@/types/shared";

/** State for the browse screens (flow F3): Explore, the product page and its tabs. */

/**
 * Explore: the list with Load more and the search box. Filters live in the URL.
 * `shown` is the query the controls display: it changes the moment a chip is
 * tapped, while the new list loads, so the tap always gets an answer.
 */
export function useExplore(initial: ProductList, query: ProductQuery) {
  const router = useRouter();
  const pathname = usePathname();
  const [navigating, startNavigation] = useTransition();
  const [shown, setShown] = useOptimistic(query);
  const { loadMore, pending } = useLoadMoreProducts();

  const [products, setProducts] = useState<ProductSummary[]>(initial.data);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [search, setSearch] = useState(query.q ?? "");

  const go = (next: ProductQuery) =>
    startNavigation(() => {
      setShown(next);
      router.replace(`${pathname}${toSearch(next)}`, { scroll: false });
    });

  function onSearch(e: FormEvent) {
    e.preventDefault();
    go({ ...query, q: search.trim() || undefined });
  }

  async function onMore() {
    if (!cursor) return;
    setMoreError(null);
    const res = await loadMore(query, cursor);
    if (!res.ok) return setMoreError(res.error.message);
    setProducts((prev) => [...prev, ...res.data.data]);
    setCursor(res.data.nextCursor);
  }

  return { navigating, shown, pending, products, cursor, moreError, search, setSearch, go, onSearch, onMore };
}

/** Watchlist: saved products with Load more (endpoint 32a). */
export function useWatchlist(initial: Page<ProductSummary>) {
  const { loadMore, pending } = useLoadMoreWatchlist();
  const [products, setProducts] = useState(initial.data);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [moreError, setMoreError] = useState<string | null>(null);

  async function onMore() {
    if (!cursor) return;
    setMoreError(null);
    const res = await loadMore(cursor);
    if (!res.ok) return setMoreError(res.error.message);
    setProducts((prev) => [...prev, ...res.data.data]);
    setCursor(res.data.nextCursor);
  }

  return { products, cursor, moreError, pending, onMore };
}

/** The Documents tab: opens a document's short-lived link, one at a time. */
export function useDocuments(slug: string) {
  const { open } = useOpenDocument();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function openDoc(id: string) {
    setBusy(id);
    setError(null);
    const res = await open(slug, id);
    setBusy(null);
    if (res.ok) window.location.assign(res.data.url);
    else setError(res.error.message);
  }

  return { busy, error, openDoc };
}

/** The Sales tab: a range of monthly or daily sales, loaded when the tab opens, and the bar picked. */
export function useSalesPanel(slug: string) {
  const { load, pending } = useSales();
  const [range, setRange] = useState<SalesRange>("30D");
  const [series, setSeries] = useState<SalesSeries | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState(-1);

  async function fetchRange(next: SalesRange) {
    setRange(next);
    const res = await load(slug, next);
    if (res.ok) {
      setSeries(res.data);
      setPicked(res.data.points.length - 1);
      setError(null);
    } else setError(res.error.message);
  }

  useEffect(() => {
    // Load the first range when the tab opens.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchRange("30D");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { pending, range, series, error, picked, setPicked, fetchRange };
}

/** Save to watchlist: changes at once, and goes back if the API says no. */
export function useWatchToggle(slug: string, watched: boolean) {
  const { setWatched } = useWatch();
  const [on, setOn] = useState(watched);
  const [failed, setFailed] = useState(false);

  async function toggle() {
    const next = !on;
    setOn(next);
    setFailed(false);
    const res = await setWatched(slug, next);
    if (!res.ok) {
      setOn(!next);
      setFailed(true);
    }
  }

  return { on, failed, toggle };
}

/**
 * Lists that load when their tab opens, with "Show more" for the next page.
 * The first page is the same call as "Show more", with no cursor.
 */
function usePagedList<T>(load: (slug: string, cursor: string | null) => Promise<ActionResult<Page<T>>>, slug: string) {
  const [items, setItems] = useState<T[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function fetchPage(from: string | null) {
    setBusy(true);
    const res = await load(slug, from);
    setBusy(false);
    if (!res.ok) return setError(res.error.message);
    setError(null);
    setItems((prev) => (from ? [...(prev ?? []), ...res.data.data] : res.data.data));
    setCursor(res.data.nextCursor);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchPage(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  return { items, setItems, cursor, error, busy, more: () => fetchPage(cursor), retry: () => fetchPage(null) };
}

/** The Updates tab. */
export function useUpdatesList(slug: string) {
  const { load } = useUpdates();
  return usePagedList<ProductUpdate>(load, slug);
}

/** The Q and A tab: the questions, and the box to ask one. A sent question goes to the top of the list. */
export function useQuestionForm(slug: string) {
  const { load } = useQuestions();
  const { ask, pending } = useAskQuestion();
  const list = usePagedList<Question>(load, slug);
  const [body, setBody] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFieldError(undefined);
    setFormError(null);
    setSent(false);
    if (body.trim().length < 10) return setFieldError("Write at least 10 characters.");
    const res = await ask(slug, body);
    if (!res.ok) {
      setFieldError(res.error.fields?.body);
      return setFormError(res.error.fields ? null : res.error.message);
    }
    setBody("");
    setSent(true);
    list.setItems((prev) => [res.data, ...(prev ?? [])]);
  }

  return { list, body, setBody, fieldError, formError, sent, pending, onSubmit };
}

/** Navy for a rise, the danger red for a fall: the two colours DESIGN.md allows for gains and losses. */
const UP = "#0b7a5f";
const DOWN = "#b42318";

/**
 * The unit value chart: loads the chart library after the page, draws the
 * candles, reports the candle under the finger or pointer, and changes range.
 */
export function useUnitValueChart(slug: string, initial: UnitValueSeries | null) {
  const { load, pending } = useUnitValue();
  const [range, setRange] = useState<UnitValueRange>(initial?.range ?? "1M");
  const [series, setSeries] = useState<UnitValueSeries | null>(initial);
  const [error, setError] = useState<string | null>(initial ? null : "The chart didn't load.");
  const [picked, setPicked] = useState<Candle | null>(null);
  const [ready, setReady] = useState(false);

  const box = useRef<HTMLDivElement>(null);
  const chart = useRef<IChartApi | null>(null);
  const candleSeries = useRef<ISeriesApi<"Candlestick"> | null>(null);

  // Build the chart once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const lib = await import("lightweight-charts");
      if (cancelled || !box.current) return;
      const c = lib.createChart(box.current, {
        autoSize: true,
        layout: {
          background: { type: lib.ColorType.Solid, color: "#ffffff" },
          textColor: "#5d6b7e",
          fontFamily: "inherit",
          attributionLogo: false,
        },
        grid: { vertLines: { visible: false }, horzLines: { color: "#edf0f4" } },
        rightPriceScale: { borderVisible: false },
        timeScale: { borderVisible: false, timeVisible: true, secondsVisible: false },
        handleScale: false,
        handleScroll: false,
      });
      const s = c.addSeries(lib.CandlestickSeries, {
        upColor: UP,
        downColor: DOWN,
        borderVisible: false,
        wickUpColor: UP,
        wickDownColor: DOWN,
        priceFormat: { type: "price", precision: 2, minMove: 0.01 },
      });
      c.subscribeCrosshairMove((param) => {
        const bar = param.seriesData.get(s) as { open: number; high: number; low: number; close: number; time: UTCTimestamp } | undefined;
        setPicked(bar ? { t: new Date((bar.time - CHART_SHIFT_S) * 1000).toISOString(), o: bar.open, h: bar.high, l: bar.low, c: bar.close } : null);
      });
      chart.current = c;
      candleSeries.current = s;
      setReady(true);
    })();
    return () => {
      cancelled = true;
      chart.current?.remove();
      chart.current = null;
      candleSeries.current = null;
    };
  }, []);

  // Draw the candles whenever they change (or once the chart is ready). Only a new
  // range refits the view, so a live update doesn't jump the chart around.
  const fitted = useRef<string | null>(null);
  useEffect(() => {
    if (!candleSeries.current || !series) return;
    candleSeries.current.setData(
      series.candles.map((k) => ({
        // The axis reads in UTC: shifted, it reads in Bangladesh time.
        time: (Math.floor(Date.parse(k.t) / 1000) + CHART_SHIFT_S) as UTCTimestamp,
        open: k.o,
        high: k.h,
        low: k.l,
        close: k.c,
      })),
    );
    if (fitted.current !== series.range) {
      chart.current?.timeScale().fitContent();
      fitted.current = series.range;
    }
  }, [series, ready]);

  // Live: re-read the open range every minute (or listen to the stream once the API has one).
  // Real candles only; nothing is drawn between updates. `changed` bumps when the latest close moves.
  const [changed, setChanged] = useState(0);
  const { updatedAt } = useLive<UnitValueSeries>({
    poll: () => loadUnitValue(slug, range),
    everyMs: 60_000,
    stream: `products/${encodeURIComponent(slug)}/unit-value?range=${range}`,
    enabled: !pending,
    onData: (next) => {
      if (next.range !== range) return;
      setSeries((prev) => {
        if (prev && prev.candles.at(-1)?.c !== next.candles.at(-1)?.c) setChanged((n) => n + 1);
        return next;
      });
      setError(null);
    },
  });

  async function pick(next: UnitValueRange) {
    setRange(next);
    setPicked(null);
    const res = await load(slug, next);
    if (res.ok) {
      setSeries(res.data);
      setError(null);
    } else {
      setError(res.error.message);
    }
  }

  return { box, pending, range, series, error, picked, pick, updatedAt, changed };
}

/** The media query each copy of the product page's funding panel polls under, so only the one on screen reads the API. */
const FUNDING_MEDIA = { phone: "(max-width: 1023.98px)", desktop: "(min-width: 1024px)" } as const;

/**
 * The product page's funding figures, kept live: re-read every 15 seconds (or
 * streamed once the API has it) while this copy of the panel is on screen.
 */
export function useLiveFunding(initial: ProductDetail, where: keyof typeof FUNDING_MEDIA) {
  const [product, setProduct] = useState(initial);
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(FUNDING_MEDIA[where]);
    const sync = () => setOnScreen(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [where]);

  const { updatedAt } = useLive<ProductDetail>({
    poll: () => loadProduct(initial.slug),
    everyMs: 15_000,
    stream: `products/${encodeURIComponent(initial.slug)}/funding`,
    enabled: onScreen,
    onData: setProduct,
  });

  return { product, updatedAt };
}
