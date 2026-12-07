"use client";

import { useUnitValueChart } from "@/hooks/browse/useBrowseScreens";
import { useNow } from "@/hooks/shared/useNow";
import { candleTime, unitValueSummary } from "@/lib/browse/format";
import { UNIT_VALUE_RANGES } from "@/lib/browse/query";
import type { Candle, UnitValueSeries } from "@/types/browse";
import { ErrorState, SegmentedControl, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

const value = (n: number) => n.toFixed(2);

/** "just now", "42s ago", "3m ago", "2h ago". */
function ago(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}

/**
 * Time until the next candle opens: the latest candle's start plus one interval.
 * From the data, not a guess; null once it is due (the next read brings it).
 */
function nextCandleIn(series: UnitValueSeries, now: number) {
  const last = series.candles.at(-1);
  if (!last) return null;
  const ms = Date.parse(last.t) + (series.interval === "1h" ? 3_600_000 : 86_400_000) - now;
  if (ms <= 0) return null;
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const sec = Math.floor((ms % 60_000) / 1000);
  const two = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${two(m)}:${two(sec)}` : `${two(m)}:${two(sec)}`;
}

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
  const { box, pending, range, series, error, picked, pick, changed } = useUnitValueChart(slug, initial);
  const now = useNow(1_000);

  const shown = picked ?? series?.candles.at(-1) ?? null;
  const pctChange = series ? change(series.candles) : null;
  const empty = series !== null && series.candles.length === 0;

  return (
    <section aria-labelledby="unit-value-title" className="rounded-2xl border border-sand-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="unit-value-title" className="flex items-center gap-2 text-sm font-semibold text-ink-900">
            Unit value
            <span className={cn("label-mono flex items-center gap-1", live ? "text-green-700" : "text-ink-400")}>
              <span className={cn("size-1.5 rounded-full", live ? "bg-green-500" : "bg-sand-300")} />
              {live ? "Live" : "Delayed"}
            </span>
          </h2>
          {shown && (
            <p className="tabular mt-1 text-2xl font-semibold tracking-[-0.02em] text-ink-900">
              {/* Keyed on each change, so the flash replays when a new close arrives. */}
              <span key={changed} className={cn("-mx-1 rounded-md px-1", changed > 0 && !picked && "motion-safe:animate-flash")}>
                {value(shown.c)}
              </span>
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

      {series && !picked && now !== null && (
        <p className="tabular mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-ink-500" aria-live="off">
          {/* The data's own time, not when we last asked: a re-read of stale data must not say "just now". */}
          <span>Last data {ago(now - Date.parse(series.updatedAt))}</span>
          {nextCandleIn(series, now) && <span>Next candle in {nextCandleIn(series, now)}</span>}
        </p>
      )}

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
        // The chart is a picture: screen readers get a summary and every candle as a table instead.
        <div className="sr-only">
          <p>{unitValueSummary(series.candles, range)}</p>
          <table>
            <caption>Unit value, {range === "ALL" ? "all time" : range}</caption>
            <thead>
              <tr>
                <th scope="col">Time</th>
                <th scope="col">Open</th>
                <th scope="col">High</th>
                <th scope="col">Low</th>
                <th scope="col">Close</th>
              </tr>
            </thead>
            <tbody>
              {series.candles.map((c) => (
                <tr key={c.t}>
                  <th scope="row">{candleTime(c.t, series.interval)}</th>
                  <td>{value(c.o)}</td>
                  <td>{value(c.h)}</td>
                  <td>{value(c.l)}</td>
                  <td>{value(c.c)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
