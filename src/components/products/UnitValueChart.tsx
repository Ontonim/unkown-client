"use client";

import { useEffect, useRef, useState } from "react";
import type { IChartApi, ISeriesApi, UTCTimestamp } from "lightweight-charts";
import { useUnitValue } from "@/hooks/browse/useBrowse";
import { UNIT_VALUE_RANGES } from "@/lib/browse/query";
import type { Candle, UnitValueRange, UnitValueSeries } from "@/types/browse";
import { ErrorState, SegmentedControl, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/** Pine for a rise, the danger red for a fall: the two colours DESIGN.md allows for gains and losses. */
const UP = "#2d7258";
const DOWN = "#a52a1c";

const value = (n: number) => n.toFixed(2);

function change(candles: Candle[]) {
  const first = candles.at(0);
  const last = candles.at(-1);
  if (!first || !last || first.o === 0) return null;
  return ((last.c - first.o) / first.o) * 100;
}

/**
 * The product's unit value as candles (endpoint 26, docs/backend-docs/04-browse.md). The chart
 * library loads only here, after the page, so other screens don't pay for it.
 * Tapping or hovering a candle shows its open, high, low and close.
 */
export function UnitValueChart({ slug, initial, live }: { slug: string; initial: UnitValueSeries | null; live: boolean }) {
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
          textColor: "#59665f",
          fontFamily: "inherit",
          attributionLogo: false,
        },
        grid: { vertLines: { visible: false }, horzLines: { color: "#edf0ee" } },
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
        setPicked(bar ? { t: new Date(bar.time * 1000).toISOString(), o: bar.open, h: bar.high, l: bar.low, c: bar.close } : null);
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

  // Draw the candles whenever they change (or once the chart is ready).
  useEffect(() => {
    if (!candleSeries.current || !series) return;
    candleSeries.current.setData(
      series.candles.map((k) => ({
        time: Math.floor(Date.parse(k.t) / 1000) as UTCTimestamp,
        open: k.o,
        high: k.h,
        low: k.l,
        close: k.c,
      })),
    );
    chart.current?.timeScale().fitContent();
  }, [series, ready]);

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

  const shown = picked ?? series?.candles.at(-1) ?? null;
  const pctChange = series ? change(series.candles) : null;
  const empty = series !== null && series.candles.length === 0;

  return (
    <section aria-labelledby="unit-value-title" className="rounded-2xl border border-sand-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="unit-value-title" className="flex items-center gap-2 text-sm font-semibold text-ink-900">
            Unit value
            <span className={cn("label-mono flex items-center gap-1", live ? "text-lime-700" : "text-ink-400")}>
              <span className={cn("size-1.5 rounded-full", live ? "bg-lime-500" : "bg-sand-300")} />
              {live ? "Live" : "Delayed"}
            </span>
          </h2>
          {shown && (
            <p className="tabular mt-1 text-2xl font-semibold tracking-[-0.02em] text-ink-900">
              {value(shown.c)}
              {pctChange !== null && !picked && (
                <span className={cn("ml-2 text-sm font-semibold", pctChange >= 0 ? "text-success-700" : "text-danger-700")}>
                  {pctChange >= 0 ? "+" : "−"}
                  {Math.abs(pctChange).toFixed(2)}% {pctChange >= 0 ? "up" : "down"}
                </span>
              )}
            </p>
          )}
        </div>
        <SegmentedControl
          label="Time range"
          options={UNIT_VALUE_RANGES.map((r) => ({ id: r, label: r === "ALL" ? "All" : r }))}
          value={range}
          onChange={pick}
        />
      </div>

      {picked && (
        <p className="tabular mt-2 text-xs text-ink-500">
          Open {value(picked.o)} · High {value(picked.h)} · Low {value(picked.l)} · Close {value(picked.c)}
        </p>
      )}

      <div className="relative mt-3 h-56 sm:h-64">
        <div ref={box} className={cn("absolute inset-0", (error || empty) && "invisible")} aria-hidden="true" />
        {pending && <Skeleton className="absolute inset-0" />}
        {error && !pending && (
          <ErrorState
            title="The chart didn't load"
            message={error}
            className="absolute inset-0 py-4"
            action={
              <button type="button" onClick={() => pick(range)} className="h-11 rounded-full border border-ink-900/20 px-5 text-sm font-semibold text-ink-900 hover:border-ink-900">
                Try again
              </button>
            }
          />
        )}
        {empty && !pending && !error && (
          <p className="absolute inset-0 flex items-center justify-center text-sm text-ink-500">No unit value history yet.</p>
        )}
      </div>

      {series && series.candles.length > 0 && (
        <p className="sr-only">
          Unit value over {range}: from {value(series.candles[0].o)} to {value(series.candles.at(-1)!.c)}.
        </p>
      )}
    </section>
  );
}
