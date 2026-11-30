"use client";

import { currency as site } from "@/data/site";
import { useEffect, useState } from "react";
import { useSales } from "@/hooks/browse/useBrowse";
import { SALES_RANGES } from "@/lib/browse/query";
import { formatCents } from "@/lib/utils/format";
import type { SalesPoint, SalesRange, SalesSeries } from "@/types/browse";
import { ErrorState, SegmentedControl, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

const periodLabel = (period: string) => {
  const [y, m, d] = period.split("-").map(Number);
  const date = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return new Intl.DateTimeFormat(site.locale, d ? { day: "numeric", month: "short", timeZone: "UTC" } : { month: "short", year: "numeric", timeZone: "UTC" }).format(date);
};

/** Revenue per day or month as bars; tap a bar to read its numbers. */
function Bars({ series, picked, onPick }: { series: SalesSeries; picked: number; onPick: (i: number) => void }) {
  const max = Math.max(1, ...series.points.map((p) => p.revenueCents));
  return (
    <div className="flex h-40 items-end gap-[2px]" role="group" aria-label="Revenue by period">
      {series.points.map((p, i) => (
        <button
          key={`${p.period}-${i}`}
          type="button"
          onClick={() => onPick(i)}
          aria-label={`${periodLabel(p.period)}: ${formatCents(p.revenueCents, series.currency)} revenue`}
          aria-pressed={i === picked}
          className="group flex h-full min-w-0 flex-1 items-end"
        >
          <span
            className={cn("block w-full rounded-t-sm transition-colors", i === picked ? "bg-pine-900" : "bg-pine-200 group-hover:bg-pine-300")}
            style={{ height: `${Math.max(2, (p.revenueCents / max) * 100)}%` }}
          />
        </button>
      ))}
    </div>
  );
}

function Row({ point, currency }: { point: SalesPoint; currency: string }) {
  const money = (c: number) => formatCents(c, currency);
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-1 py-3 text-sm sm:grid-cols-5">
      <span className="col-span-2 font-medium text-ink-900 sm:col-span-1">{periodLabel(point.period)}</span>
      <span className="text-ink-500 sm:text-ink-900">
        <span className="sm:hidden">Units </span>
        <span className="tabular">{point.unitsSold.toLocaleString(site.locale)}</span>
      </span>
      <span className="text-ink-500 sm:text-ink-900">
        <span className="sm:hidden">Revenue </span>
        <span className="tabular">{money(point.revenueCents)}</span>
      </span>
      <span className={cn("text-ink-500 sm:text-ink-900", point.profitCents < 0 && "text-danger-700 sm:text-danger-700")}>
        <span className="sm:hidden">Profit </span>
        <span className="tabular">{money(point.profitCents)}</span>
      </span>
      <span className="text-ink-500 sm:text-ink-900">
        <span className="sm:hidden">To investors </span>
        <span className="tabular">{money(point.paidToInvestorsCents)}</span>
      </span>
    </div>
  );
}

/** The Sales tab (endpoint 27, docs/backend-docs/04-browse.md): a chart and the history behind it. Loads when first opened. */
export function SalesPanel({ slug }: { slug: string }) {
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

  const point = series?.points[picked];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-ink-900">Sales and revenue</h2>
        <SegmentedControl label="Time range" options={SALES_RANGES.map((r) => ({ id: r, label: r }))} value={range} onChange={fetchRange} />
      </div>

      {error && !pending ? (
        <ErrorState
          title="Sales didn't load"
          message={error}
          className="py-6"
          action={
            <button type="button" onClick={() => fetchRange(range)} className="h-11 rounded-full border border-ink-900/20 px-5 text-sm font-semibold text-ink-900 hover:border-ink-900">
              Try again
            </button>
          }
        />
      ) : !series || pending ? (
        <Skeleton className="h-40 w-full" />
      ) : series.points.length === 0 ? (
        <p className="py-8 text-center text-sm text-ink-500">No sales reported for this period yet.</p>
      ) : (
        <>
          {point && (
            <p className="tabular text-sm text-ink-500">
              <span className="font-semibold text-ink-900">{periodLabel(point.period)}</span> ·{" "}
              {formatCents(point.revenueCents, series.currency)} revenue · {point.unitsSold.toLocaleString(site.locale)} sold
            </p>
          )}
          <Bars series={series} picked={picked} onPick={setPicked} />
          <div>
            <div className="hidden grid-cols-5 gap-x-4 border-b border-sand-200 pb-2 text-xs text-ink-500 sm:grid">
              <span>{series.interval === "1d" ? "Day" : "Month"}</span>
              <span>Units sold</span>
              <span>Revenue</span>
              <span>Profit</span>
              <span>Paid to investors</span>
            </div>
            <div className="divide-y divide-sand-200">
              {[...series.points].reverse().map((p, i) => (
                <Row key={`${p.period}-${i}`} point={p} currency={series.currency} />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
