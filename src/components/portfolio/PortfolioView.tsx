"use client";

import { usePortfolioList } from "@/hooks/portfolio/usePortfolioScreens";
import { INVESTMENT_FILTERS } from "@/lib/portfolio/portfolio";
import type { Page } from "@/types/browse";
import type { Investment, InvestmentFilter } from "@/types/investment";
import { ButtonLink, EmptyState, FormError, SegmentedControl } from "@/components/ui";
import { InvestmentRow } from "./InvestmentRow";

const empty: Record<InvestmentFilter, { title: string; body: string }> = {
  active: { title: "Nothing invested right now", body: "Pick a product to invest in. Each investment shows here with its countdown." },
  completed: { title: "No results yet", body: "When an investment pays out or unlocks, what it made or lost shows here." },
  cancelled: { title: "Nothing cancelled", body: "Investments you cancel in their first 15 minutes show here." },
};

/**
 * The Portfolio list (flow F8): Active, Completed and Cancelled, as rows, with
 * Show more. The tab lives in the URL, so Back and a shared link keep it.
 */
export function PortfolioView({ filter, initial }: { filter: InvestmentFilter; initial: Page<Investment> }) {
  const { items, cursor, error, pending, more, showFilter } = usePortfolioList(filter, initial);

  return (
    <div className="space-y-4">
      <SegmentedControl label="Show investments" options={INVESTMENT_FILTERS} value={filter} onChange={showFilter} />

      {items.length === 0 ? (
        <EmptyState
          icon="chart"
          title={empty[filter].title}
          className="rounded-2xl border border-sand-200"
          action={
            filter === "active" ? (
              <ButtonLink href="/app/explore">Explore products</ButtonLink>
            ) : (
              <ButtonLink href="/app/portfolio" variant="secondary">
                See active investments
              </ButtonLink>
            )
          }
        >
          {empty[filter].body}
        </EmptyState>
      ) : (
        <ul className="divide-y divide-sand-200 rounded-2xl border border-sand-200">
          {items.map((inv) => (
            <InvestmentRow key={inv.id} investment={inv} />
          ))}
        </ul>
      )}

      {error && <FormError>{error}</FormError>}
      {cursor && (
        <button
          type="button"
          onClick={more}
          disabled={pending}
          className="h-11 w-full rounded-full border border-ink-900/20 text-sm font-semibold text-ink-900 hover:border-ink-900 disabled:opacity-70"
        >
          {pending ? "Loading…" : "Show more"}
        </button>
      )}
    </div>
  );
}
