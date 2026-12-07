"use client";

import type { ReactNode } from "react";
import { useExplore } from "@/hooks/browse/useBrowseScreens";
import { countryName } from "@/lib/api/mappers";
import { isFullyFunded } from "@/lib/browse/format";
import { activeFilterCount, DEFAULT_SORT, PLANS, SORTS } from "@/lib/browse/query";
import type { ProductList, ProductQuery } from "@/types/browse";
import { ProductGrid } from "@/components/products/ProductCard";
import { EmptyState, Icon, inputClass } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

type Facets = ProductList["facets"];

const chipClass = (on: boolean) =>
  cn(
    "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
    on ? "border-navy-900 bg-navy-900 text-white" : "border-ink-900/15 bg-white text-ink-900 hover:border-navy-300 hover:bg-navy-50",
  );

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={chipClass(on)}>
      {children}
    </button>
  );
}

/** A native select dressed as a chip: the phone's own picker, one tap from the list. */
function SelectChip({
  label,
  value,
  on,
  onChange,
  children,
  className,
}: {
  label: string;
  value: string;
  on: boolean;
  onChange: (value: string) => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("relative inline-flex h-11 shrink-0 items-center", className)}>
      <span className="sr-only">{label}</span>
      <Icon name="chevronDown" className={cn("pointer-events-none absolute right-3.5 size-4", on ? "text-white" : "text-navy-700")} />
      <select value={value} onChange={(e) => onChange(e.target.value)} className={cn(chipClass(on), "appearance-none pr-10 [field-sizing:content] focus:border-navy-500 [&>option]:bg-white [&>option]:text-ink-900")}>
        {children}
      </select>
    </label>
  );
}

/**
 * Explore (flow F3): search, category chips, plan and country, the sort next
 * to the count, the product grid and "Load more". Every filter is a control
 * on the page that shows its own state, so nothing is said twice. Filters
 * live in the URL, so Back from a product returns to the same filtered list.
 * `suggestions` are categories to offer when nothing matched.
 */
export function ExploreView({ initial, query, suggestions = [] }: { initial: ProductList; query: ProductQuery; suggestions?: Facets["categories"] }) {
  const { navigating, shown, pending, products, cursor, moreError, search, setSearch, go, onSearch, onMore } = useExplore(initial, query);
  const { categories, countries } = initial.facets;

  const sort = shown.sort ?? DEFAULT_SORT;
  const narrowing = activeFilterCount(shown) + (shown.q ? 1 : 0);
  // A full campaign has no space to invest in: it goes last, unless the list is ranked by funding.
  const ordered = sort === "most_funded" ? products : [...products.filter((p) => !isFullyFunded(p.campaign)), ...products.filter((p) => isFullyFunded(p.campaign))];
  const n = products.length;
  const countText = navigating ? "Updating…" : n === 0 ? "" : `${n}${cursor ? "+" : ""} ${n === 1 && !cursor ? "product" : "products"}`;

  return (
    <div className="space-y-4">
      <form role="search" onSubmit={onSearch} className="flex gap-2">
        <label htmlFor="explore-q" className="sr-only">
          Search products or companies
        </label>
        <div className="relative min-w-0 flex-1">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-400" />
          <input
            id="explore-q"
            type="search"
            enterKeyHint="search"
            maxLength={100}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products or companies"
            className={cn(inputClass, "h-12 pl-11")}
          />
        </div>
        <button type="submit" className="hidden h-12 shrink-0 rounded-full bg-navy-900 px-6 text-sm font-semibold text-white transition-colors hover:bg-navy-700 sm:block">
          Search
        </button>
      </form>

      {/* Categories: the quickest way in. On phones the row scrolls, and fades at the edge to say so. */}
      {categories.length > 0 && (
        <nav
          aria-label="Categories"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [mask-image:linear-gradient(to_right,#000_85%,transparent)] [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 sm:[mask-image:none]"
        >
          <Chip on={!shown.category} onClick={() => go({ ...shown, category: undefined })}>
            All categories
          </Chip>
          {categories.map((c) => (
            <Chip key={c.id} on={shown.category === c.id} onClick={() => go({ ...shown, category: shown.category === c.id ? undefined : c.id })}>
              {c.label}
              <span className={cn("tabular", shown.category === c.id ? "text-navy-200" : "text-ink-400")}>{c.count}</span>
            </Chip>
          ))}
        </nav>
      )}

      {/* One row on phones: it scrolls rather than wrapping a third line of controls above the list. */}
      <div className="-mx-4 -mt-1 flex items-center gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {PLANS.map((p) => (
          <Chip key={p.id} on={shown.plan === p.id} onClick={() => go({ ...shown, plan: shown.plan === p.id ? undefined : p.id })}>
            <span aria-hidden="true" className={cn("size-2 rounded-full", p.id === "high_risk" ? "bg-caution-400" : "bg-navy-300")} />
            {p.label}
          </Chip>
        ))}
        {(countries.length > 1 || shown.country) && (
          <SelectChip label="Country" value={shown.country ?? ""} on={!!shown.country} onChange={(v) => go({ ...shown, country: v || undefined })}>
            <option value="">Country</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {countryName(c.code)} ({c.count})
              </option>
            ))}
          </SelectChip>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <p className="tabular mr-1 text-sm font-medium text-ink-700" aria-live="polite">
          {navigating && <span aria-hidden="true" className="mr-2 inline-block size-3.5 animate-spin rounded-full border-2 border-navy-200 border-t-navy-700 align-[-2px]" />}
          {countText}
        </p>
        {shown.q && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              go({ ...shown, q: undefined });
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-navy-50 pr-2 pl-3 text-xs font-semibold text-navy-900 transition-colors hover:bg-navy-100"
          >
            “{shown.q}”
            <Icon name="x" className="size-3.5" />
            <span className="sr-only">Clear search</span>
          </button>
        )}
        {narrowing > 1 && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              go({ sort: shown.sort });
            }}
            className="h-8 px-2 text-xs font-semibold text-navy-700 underline-offset-4 hover:underline"
          >
            Clear all
          </button>
        )}
        <SelectChip label="Sort by" value={sort} on={false} onChange={(v) => go({ ...shown, sort: v as typeof sort })} className="ml-auto">
          {SORTS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </SelectChip>
      </div>

      <h2 className="sr-only">Products</h2>
      <div aria-busy={navigating} className={cn("transition-opacity", navigating && "opacity-50")}>
        {n === 0 ? (
          <NoMatch query={query} suggestions={suggestions} go={go} onClear={() => setSearch("")} />
        ) : (
          <ProductGrid products={ordered} />
        )}
      </div>

      {cursor && (
        <div className="pt-2">
          {moreError && <p className="mb-2 text-center text-[13px] font-medium text-danger-700">{moreError}</p>}
          <button type="button" onClick={onMore} disabled={pending} className="h-12 w-full rounded-full border border-ink-900/20 text-sm font-semibold text-ink-900 hover:border-ink-900 disabled:opacity-70">
            {pending ? "Loading…" : "Load more"}
          </button>
        </div>
      )}
    </div>
  );
}

/** Nothing matched: say what was searched, and offer categories to browse so it isn't a dead end. */
function NoMatch({
  query,
  suggestions,
  go,
  onClear,
}: {
  query: ProductQuery;
  suggestions: Facets["categories"];
  go: (next: ProductQuery) => void;
  onClear: () => void;
}) {
  const onlySearch = !!query.q && activeFilterCount(query) === 0;
  return (
    <EmptyState
      icon="search"
      title={query.q ? `Nothing matches “${query.q}”` : "No products match"}
      action={
        <div className="flex flex-col items-center gap-4">
          {suggestions.length > 0 && (
            <ul aria-label="Browse a category" className="flex flex-wrap justify-center gap-2">
              {suggestions.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onClear();
                      go({ category: c.id, sort: query.sort });
                    }}
                    className={chipClass(false)}
                  >
                    {c.label}
                    <span className="tabular text-ink-400">{c.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            onClick={() => {
              onClear();
              go({ sort: query.sort });
            }}
            className="h-11 rounded-full border border-ink-900/20 px-5 text-sm font-semibold text-ink-900 hover:border-ink-900"
          >
            {onlySearch ? "Clear search" : "Clear search and filters"}
          </button>
        </div>
      }
    >
      {onlySearch ? "Check the spelling, or browse a category." : "Try removing a filter."}
    </EmptyState>
  );
}
