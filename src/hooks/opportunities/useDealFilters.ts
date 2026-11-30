"use client";

import { useDeferredValue, useState } from "react";
import { fundedPercent } from "@/lib/opportunities/funding";
import type { Deal, Risk } from "@/types/opportunity";

/** How open rounds can be ordered, on /opportunities and the homepage. */
export const DEAL_SORTS = {
  closing: { label: "Closing soonest", fn: (a: Deal, b: Deal) => a.daysLeft - b.daysLeft },
  funded: { label: "Most funded", fn: (a: Deal, b: Deal) => fundedPercent(b) - fundedPercent(a) },
  minimum: { label: "Lowest minimum", fn: (a: Deal, b: Deal) => a.minInvestment - b.minInvestment },
  open: { label: "Most time left", fn: (a: Deal, b: Deal) => b.daysLeft - a.daysLeft },
} as const;

export type DealSortKey = keyof typeof DEAL_SORTS;
export const DEAL_RISKS: ("All" | Risk)[] = ["All", "Moderate", "Elevated", "High"];

/** /opportunities: sector, risk, search and sort, and the rounds they leave on screen. */
export function useDealFilters(deals: Deal[]) {
  const sectors = ["All", ...Array.from(new Set(deals.map((d) => d.sector))).sort()];
  const [sector, setSector] = useState("All");
  const [risk, setRisk] = useState<(typeof DEAL_RISKS)[number]>("All");
  const [sort, setSort] = useState<DealSortKey>("closing");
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
    .sort(DEAL_SORTS[sort].fn);

  const reset = () => {
    setSector("All");
    setRisk("All");
    setQuery("");
  };

  return { sectors, sector, setSector, risk, setRisk, sort, setSort, query, setQuery, visible, reset };
}
