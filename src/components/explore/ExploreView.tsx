"use client";

import type { ReactNode } from "react";
import { useExplore } from "@/hooks/browse/useBrowseScreens";
import { countryName } from "@/lib/api/mappers";
import { activeFilterCount, DEFAULT_SORT, PLANS, SORTS } from "@/lib/browse/query";
import type { ProductList, ProductQuery } from "@/types/browse";
import { ProductGrid } from "@/components/products/ProductCard";
import { EmptyState, Icon, Sheet, inputClass } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
        on ? "border-pine-900 bg-pine-900 text-white" : "border-ink-900/15 bg-white text-ink-900 hover:border-pine-300 hover:bg-pine-50",
      )}
    >
      {children}
    </button>
  );
}

function Choice({ name, checked, onChange, label, count }: { name: string; checked: boolean; onChange: () => void; label: string; count?: number }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-2 hover:bg-pine-50/60">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="size-4 accent-pine-900" />
      <span className="flex-1 text-sm text-ink-900">{label}</span>
      {count !== undefined && <span className="tabular text-xs text-ink-500">{count}</span>}
    </label>
  );
}

/**
 * Explore (flow F3): search, quick plan chips, a filter sheet, the product
 * grid and "Load more". Filters live in the URL, so Back from a product
 * returns to the same filtered list.
 */
export function ExploreView({ initial, query }: { initial: ProductList; query: ProductQuery }) {
  const { navigating, pending, products, cursor, moreError, search, setSearch, sheetOpen, setSheetOpen, draft, setDraft, go, onSearch, onMore } =
    useExplore(initial, query);

  const filters = activeFilterCount(query);
  const { categories, countries } = initial.facets;

  const sort = query.sort ?? DEFAULT_SORT;
  const countryCount = countries.length;
  const total = categories.reduce((n, c) => n + c.count, 0);
  // What is narrowing the list, each removable in one tap.
  const pills = [
    query.q && { key: "q", label: `“${query.q}”`, clear: { ...query, q: undefined } },
    query.category && { key: "category", label: categories.find((c) => c.id === query.category)?.label ?? query.category, clear: { ...query, category: undefined } },
    query.country && { key: "country", label: countryName(query.country), clear: { ...query, country: undefined } },
    query.plan && { key: "plan", label: PLANS.find((p) => p.id === query.plan)?.label ?? query.plan, clear: { ...query, plan: undefined } },
  ].filter(Boolean) as Array<{ key: string; label: string; clear: ProductQuery }>;

  return (
    <div className={cn("space-y-5 transition-opacity", navigating && "opacity-60")}>
      <div>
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
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search a product, company or sector"
              className={cn(inputClass, "h-12 pl-11")}
            />
          </div>
          <button type="submit" className="hidden h-12 shrink-0 rounded-full bg-pine-900 px-6 text-sm font-semibold text-white transition-colors hover:bg-pine-700 sm:block">
            Search
          </button>
        </form>
        {total > 0 && (
          <p className="tabular mt-2 text-sm text-ink-500">
            {total} open from {countryCount} {countryCount === 1 ? "country" : "countries"}
          </p>
        )}
      </div>

      {/* Categories, always visible: the quickest way to narrow the list. */}
      {categories.length > 0 && (
        <nav aria-label="Categories" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          <Chip on={!query.category} onClick={() => go({ ...query, category: undefined })}>
            All
          </Chip>
          {categories.map((c) => (
            <Chip key={c.id} on={query.category === c.id} onClick={() => go({ ...query, category: query.category === c.id ? undefined : c.id })}>
              {c.label}
              <span className={cn("tabular", query.category === c.id ? "text-pine-200" : "text-ink-400")}>{c.count}</span>
            </Chip>
          ))}
        </nav>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Chip
          on={filters > 0}
          onClick={() => {
            setDraft(query);
            setSheetOpen(true);
          }}
        >
          <Icon name="layers" className="size-4" />
          Filters{filters > 0 && ` (${filters})`}
        </Chip>
        {PLANS.map((p) => (
          <Chip key={p.id} on={query.plan === p.id} onClick={() => go({ ...query, plan: query.plan === p.id ? undefined : p.id })}>
            <span aria-hidden="true" className={cn("size-2 rounded-full", p.id === "high_risk" ? "bg-caution-400" : "bg-pine-300")} />
            {p.label}
          </Chip>
        ))}
        <label className="relative ml-auto inline-flex h-11 items-center">
          <span className="sr-only">Sort by</span>
          <Icon name="chevronDown" className="pointer-events-none absolute right-3.5 size-4 text-pine-700" />
          <select
            value={sort}
            onChange={(e) => go({ ...query, sort: e.target.value as typeof sort })}
            className="h-11 appearance-none rounded-full border border-ink-900/15 bg-white pr-10 pl-4 text-sm font-medium text-ink-900 transition-colors hover:border-pine-300 focus:border-pine-500"
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-1 text-sm font-medium text-ink-700" aria-live="polite">
          {products.length === 0 ? "No products" : `${products.length}${cursor ? "+" : ""} products`}
        </p>
        {pills.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => go(f.clear)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-pine-50 pr-2 pl-3 text-xs font-semibold text-pine-900 transition-colors hover:bg-pine-100"
          >
            {f.label}
            <Icon name="x" className="size-3.5" />
            <span className="sr-only">Remove filter</span>
          </button>
        ))}
        {pills.length > 1 && (
          <button type="button" onClick={() => go({ sort: query.sort })} className="h-8 px-2 text-xs font-semibold text-pine-700 underline-offset-4 hover:underline">
            Clear all
          </button>
        )}
      </div>

      {products.length === 0 ? (
        <EmptyState
          icon="search"
          title="No products match"
          action={
            <button type="button" onClick={() => go({})} className="h-11 rounded-full border border-ink-900/20 px-5 text-sm font-semibold text-ink-900 hover:border-ink-900">
              Clear search and filters
            </button>
          }
        >
          Try fewer filters or another word.
        </EmptyState>
      ) : (
        <ProductGrid products={products} />
      )}

      {cursor && (
        <div className="pt-2">
          {moreError && <p className="mb-2 text-center text-[13px] font-medium text-danger-700">{moreError}</p>}
          <button type="button" onClick={onMore} disabled={pending} className="h-12 w-full rounded-full border border-ink-900/20 text-sm font-semibold text-ink-900 hover:border-ink-900 disabled:opacity-70">
            {pending ? "Loading…" : "Load more"}
          </button>
        </div>
      )}

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Filters"
        footer={
          <div className="flex gap-3">
            <button type="button" onClick={() => setDraft({ q: query.q })} className="h-12 flex-1 rounded-full border border-ink-900/20 text-sm font-semibold text-ink-900">
              Clear
            </button>
            <button
              type="button"
              onClick={() => {
                setSheetOpen(false);
                go(draft);
              }}
              className="h-12 flex-[2] rounded-full bg-pine-900 text-sm font-semibold text-white hover:bg-pine-700"
            >
              Show products
            </button>
          </div>
        }
      >
        <div className="space-y-6">
          <fieldset>
            <legend className="text-sm font-semibold text-ink-900">Sort by</legend>
            <div className="mt-2">
              {SORTS.map((s) => (
                <Choice key={s.id} name="sort" label={s.label} checked={(draft.sort ?? DEFAULT_SORT) === s.id} onChange={() => setDraft({ ...draft, sort: s.id })} />
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-sm font-semibold text-ink-900">Plan</legend>
            <div className="mt-2">
              <Choice name="plan" label="Any plan" checked={!draft.plan} onChange={() => setDraft({ ...draft, plan: undefined })} />
              {PLANS.map((p) => (
                <Choice key={p.id} name="plan" label={p.label} checked={draft.plan === p.id} onChange={() => setDraft({ ...draft, plan: p.id })} />
              ))}
            </div>
          </fieldset>
          {categories.length > 0 && (
            <fieldset>
              <legend className="text-sm font-semibold text-ink-900">Category</legend>
              <div className="mt-2">
                <Choice name="category" label="Any category" checked={!draft.category} onChange={() => setDraft({ ...draft, category: undefined })} />
                {categories.map((c) => (
                  <Choice key={c.id} name="category" label={c.label} count={c.count} checked={draft.category === c.id} onChange={() => setDraft({ ...draft, category: c.id })} />
                ))}
              </div>
            </fieldset>
          )}
          {countries.length > 0 && (
            <fieldset>
              <legend className="text-sm font-semibold text-ink-900">Country</legend>
              <div className="mt-2">
                <Choice name="country" label="Any country" checked={!draft.country} onChange={() => setDraft({ ...draft, country: undefined })} />
                {countries.map((c) => (
                  <Choice key={c.code} name="country" label={countryName(c.code)} count={c.count} checked={draft.country === c.code} onChange={() => setDraft({ ...draft, country: c.code })} />
                ))}
              </div>
            </fieldset>
          )}
        </div>
      </Sheet>
    </div>
  );
}
