"use client";

import { useDeferredValue, useState } from "react";
import { fundedPercent } from "@/lib/opportunities/funding";
import type { Deal, Risk } from "@/types/opportunity";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { DealCard } from "@/components/opportunities/DealCard";

const sorts = {
  closing: { label: "Closing soonest", fn: (a: Deal, b: Deal) => a.daysLeft - b.daysLeft },
  funded: { label: "Most funded", fn: (a: Deal, b: Deal) => fundedPercent(b) - fundedPercent(a) },
  minimum: { label: "Lowest minimum", fn: (a: Deal, b: Deal) => a.minInvestment - b.minInvestment },
  open: { label: "Most time left", fn: (a: Deal, b: Deal) => b.daysLeft - a.daysLeft },
} as const;

type SortKey = keyof typeof sorts;
const risks: ("All" | Risk)[] = ["All", "Moderate", "Elevated", "High"];

export function OpportunitiesExplorer({ deals }: { deals: Deal[] }) {
  const sectors = ["All", ...Array.from(new Set(deals.map((d) => d.sector))).sort()];
  const [sector, setSector] = useState("All");
  const [risk, setRisk] = useState<(typeof risks)[number]>("All");
  const [sort, setSort] = useState<SortKey>("closing");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  const visible = deals
    .filter((d) => sector === "All" || d.sector === sector)
    .filter((d) => risk === "All" || d.risk === risk)
    .filter(
      (d) =>
        !deferredQuery ||
        [d.name, d.sector, d.location, d.summary].some((field) => field.toLowerCase().includes(deferredQuery)),
    )
    .sort(sorts[sort].fn);

  const reset = () => {
    setSector("All");
    setRisk("All");
    setQuery("");
  };

  return (
    <div>
      <div className="rounded-2xl border border-sand-200 bg-surface p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Search companies</span>
            <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by business, sector or country"
              className="h-11 w-full rounded-xl border border-sand-200 bg-sand-50 pr-4 pl-10 text-sm text-ink-900 placeholder:text-ink-400 focus:border-pine-300 focus:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-pine-600"
            />
          </label>
          <div className="grid grid-cols-2 gap-3 lg:flex">
            <Select label="Risk" value={risk} onChange={(v) => setRisk(v as typeof risk)} options={risks.map((r) => [r, r === "All" ? "All risk levels" : `${r} risk`])} />
            <Select
              label="Sort"
              value={sort}
              onChange={(v) => setSort(v as SortKey)}
              options={Object.entries(sorts).map(([k, s]) => [k, s.label])}
            />
          </div>
        </div>

        <div className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]" role="group" aria-label="Filter by sector">
          {sectors.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={sector === s}
              onClick={() => setSector(s)}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                sector === s ? "bg-pine-900 text-white" : "bg-sand-100 text-ink-700 hover:bg-sand-200",
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-sm text-ink-500" aria-live="polite">
        Showing <span className="font-semibold text-ink-900">{visible.length}</span> of {deals.length} open listings
      </p>

      {visible.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((deal) => (
            <DealCard key={deal.slug} deal={deal} className="animate-fade-in" />
          ))}
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-sand-300 bg-surface px-6 py-16 text-center">
          <Icon name="search" className="size-8 text-ink-400" />
          <p className="mt-4 font-semibold text-ink-900">No listings match these filters</p>
          <p className="mt-1 text-sm text-ink-500">Try a different sector or risk level.</p>
          <button
            type="button"
            onClick={reset}
            className="mt-5 rounded-full border border-sand-300 px-4 py-2 text-sm font-semibold text-pine-700 hover:bg-pine-50"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [string, string][];
}) {
  return (
    <label className="relative">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full appearance-none rounded-xl border border-sand-200 bg-sand-50 pr-9 pl-3.5 text-sm font-medium text-ink-900 focus:border-pine-300 focus:bg-surface focus:outline-none lg:w-48"
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <Icon name="chevronDown" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-500" />
    </label>
  );
}
