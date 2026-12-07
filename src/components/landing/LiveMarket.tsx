"use client";

import { deals } from "@/data/deals";
import { fundedPercent } from "@/lib/opportunities/funding";
import { formatMoney, formatNumber } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { useLiveFeed } from "@/hooks/landing/useLiveFeed";
import { useNow } from "@/hooks/shared/useNow";
import type { LiveSnapshot } from "@/types/live";

const ago = (now: number | null, at: number) => {
  if (!now || !at) return "Earlier today";
  const s = Math.max(0, Math.round((now - at) / 1000));
  if (s < 5) return "Just now";
  if (s < 60) return `${s}s ago`;
  return `${Math.round(s / 60)} min ago`;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Live platform activity: committed money per interval, next round closing, latest commitments. */
export function LiveMarket({ className }: { className?: string }) {
  const snap = useLiveFeed();
  const now = useNow(1_000);

  return (
    <section
      aria-label="Live activity on Unisonex"
      className={cn("overflow-hidden rounded-2xl border border-ink-900/10 bg-white shadow-lift", className)}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-ink-900/10 px-5 py-3">
        <p className="label-mono flex items-center gap-2 text-ink-900">
          <span className="relative flex size-2" aria-hidden="true">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-green-500 opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-green-500" />
          </span>
          Live activity
        </p>
        <p className="label-mono text-ink-400">
          {snap.loading ? (
            "Connecting…"
          ) : snap.sample ? (
            <span className="rounded-full border border-ink-900/15 px-2 py-0.5 text-ink-500">Sample data</span>
          ) : (
            `Updated ${ago(now, snap.updatedAt ?? 0).toLowerCase()}`
          )}
        </p>
      </div>

      {/* Headline figures */}
      <dl className="grid grid-cols-2 border-b border-ink-900/10">
        <div className="min-w-0 px-5 py-4">
          <dt className="label-mono text-ink-400">Committed today</dt>
          <dd className="mt-1.5 text-[1.75rem] leading-none tracking-[-0.03em] text-ink-900 tabular sm:text-3xl">
            {snap.loading ? "—" : formatMoney(snap.committedToday)}
          </dd>
        </div>
        <div className="min-w-0 border-l border-ink-900/10 px-5 py-4">
          <dt className="label-mono text-ink-400">Investors today</dt>
          <dd className="mt-1.5 text-[1.75rem] leading-none tracking-[-0.03em] text-ink-900 tabular sm:text-3xl">
            {snap.loading ? "—" : formatNumber(snap.investorsToday)}
          </dd>
        </div>
      </dl>

      <FlowChart series={snap.series} />
      <NextClose now={now} snap={snap} />
      <Activity events={snap.events} now={now} loading={snap.loading} />
    </section>
  );
}

/* --------------------------------------------------------------------------
 * Flow chart: one bar per interval, newest on the right and still filling,
 * with the running total drawn over it. Not a price chart: private shares
 * have no market price, so the chart plots money committed.
 * ----------------------------------------------------------------------- */
function FlowChart({ series }: { series: number[] }) {
  const max = Math.max(...series, 1) * 1.15;
  const totals = series.reduce<number[]>((acc, v) => [...acc, (acc.at(-1) ?? 0) + v], []);
  const top = totals.at(-1) || 1;
  const line = totals.map((t, i) => `${i + 0.5},${100 - (t / top) * 92}`).join(" ");
  const last = series.at(-1) ?? 0;

  return (
    <figure className="border-b border-ink-900/10 px-5 pt-4 pb-3">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] font-medium text-ink-900">Committed, last 3 min</span>
        <span className="label-mono text-ink-500 tabular">Now {formatMoney(last)}</span>
      </figcaption>

      <div className="relative mt-4 h-36 sm:h-40" aria-hidden="true">
        {/* Gridlines */}
        {[25, 50, 75].map((y) => (
          <span key={y} className="absolute inset-x-0 border-t border-dashed border-ink-900/8" style={{ top: `${y}%` }} />
        ))}

        <div className="absolute inset-0 flex items-end gap-[3px]">
          {series.map((v, i) => {
            const live = i === series.length - 1;
            return (
              <span
                key={i}
                className={cn(
                  "flex-1 rounded-t-[2px] transition-[height] duration-700 ease-luxe",
                  live ? "bg-green-400" : "bg-navy-200",
                )}
                style={{ height: `${Math.max((v / max) * 100, 2)}%` }}
              />
            );
          })}
        </div>

        <svg
          viewBox={`0 0 ${series.length} 100`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
        >
          <polyline
            points={line}
            fill="none"
            stroke="var(--color-navy-900)"
            strokeWidth="1.75"
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
            className="transition-all duration-700"
          />
        </svg>
      </div>

      <div className="mt-2 flex items-center justify-between text-[11px] text-ink-400">
        <span>3 min ago</span>
        <span className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-navy-200" />
            Per 5 seconds
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-3 rounded-full bg-navy-900" />
            Running total
          </span>
        </span>
        <span>Now</span>
      </div>
    </figure>
  );
}

/* Countdown to the real closing time of the round that closes next. */
function NextClose({ now, snap }: { now: number | null; snap: LiveSnapshot }) {
  // Real feed: the API names the round and its closing time.
  // Sample feed: the sample listing with the fewest days left, closing at 18:00 that day.
  const sampleDeal = [...deals].sort((a, b) => a.daysLeft - b.daysLeft)[0];
  const next = snap.nextClosing;
  const name = snap.loading ? "—" : next ? next.name : snap.sample ? sampleDeal.name : null;
  const pct = next ? next.fundedPercent : snap.sample ? fundedPercent(sampleDeal) : 0;

  if (name === null) {
    return (
      <div className="border-b border-ink-900/10 px-5 py-4">
        <p className="label-mono text-ink-400">Next round to close</p>
        <p className="mt-2 text-[13px] text-ink-500">No rounds are open right now.</p>
      </div>
    );
  }

  let parts: [string, string][] = [
    ["--", "days"],
    ["--", "hrs"],
    ["--", "min"],
    ["--", "sec"],
  ];
  if (now && !snap.loading) {
    let closesAt: number;
    if (next) {
      closesAt = Date.parse(next.closesAt);
    } else {
      const close = new Date(now);
      close.setDate(close.getDate() + sampleDeal.daysLeft);
      close.setHours(18, 0, 0, 0);
      closesAt = close.getTime();
    }
    const left = Math.max(0, Math.floor((closesAt - now) / 1000));
    parts = [
      [String(Math.floor(left / 86_400)), "days"],
      [pad(Math.floor((left % 86_400) / 3_600)), "hrs"],
      [pad(Math.floor((left % 3_600) / 60)), "min"],
      [pad(left % 60), "sec"],
    ];
  }

  return (
    <div className="border-b border-ink-900/10 px-5 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="label-mono text-ink-400">Next round to close</p>
        <p className="truncate text-[13px] font-medium text-ink-900">{name}</p>
      </div>

      <div className="mt-3 flex items-end justify-between gap-4">
        <p className="flex items-end gap-1.5" aria-live="off">
          {parts.map(([value, unit], i) => (
            <span key={unit} className="flex items-end gap-1.5">
              <span className="flex flex-col items-center">
                <span className="min-w-[2.6ch] rounded-md bg-sand-50 px-1.5 py-1 text-center text-2xl leading-none tracking-[-0.02em] text-ink-900 tabular sm:text-[1.75rem]">
                  {value}
                </span>
                <span className="label-mono mt-1 text-[10px] text-ink-400">{unit}</span>
              </span>
              {i < parts.length - 1 && <span className="pb-5 text-ink-400">:</span>}
            </span>
          ))}
        </p>
        <p className="text-right text-xs text-ink-500 tabular">
          <span className="block text-base font-medium text-ink-900">{pct}%</span>
          funded
        </p>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-sand-100">
        <div className="h-full rounded-full bg-navy-900" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Activity({
  events,
  now,
  loading,
}: {
  events: { id: string; text: string; at: number }[];
  now: number | null;
  loading?: boolean;
}) {
  return (
    <div className="px-5 py-4">
      <p className="label-mono text-ink-400">Latest</p>
      {!loading && events.length === 0 && <p className="mt-2 text-[13px] text-ink-500">No commitments yet today.</p>}
      <ul className="mt-2 space-y-2.5" aria-live="polite">
        {events.map((e, i) => (
          <li key={e.id} className="flex items-start gap-2.5 text-[13px] leading-snug">
            <span
              className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", i === 0 ? "bg-green-500" : "bg-navy-200")}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1 animate-fade-in text-ink-700">{e.text}</span>
            <span className="shrink-0 text-[11px] text-ink-400 tabular">{ago(now, e.at)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
