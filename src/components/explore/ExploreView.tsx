"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useLoadMoreProducts } from "@/hooks/browse/useBrowse";
import { countryName } from "@/lib/api/mappers";
import { activeFilterCount, DEFAULT_SORT, PLANS, SORTS, toSearch } from "@/lib/browse/query";
import type { ProductList, ProductQuery, ProductSummary } from "@/types/browse";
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
        "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors",
        on ? "border-pine-900 bg-pine-900 text-white" : "border-ink-900/15 text-ink-900 hover:border-ink-900/40",
      )}
    >
      {children}
    </button>
  );
}

function Choice({ name, checked, onChange, label, count }: { name: string; checked: boolean; onChange: () => void; label: string; count?: number }) {
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-2 hover:bg-sand-50">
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
  const router = useRouter();
  const pathname = usePathname();
  const [navigating, startNavigation] = useTransition();
  const { loadMore, pending } = useLoadMoreProducts();

  const [products, setProducts] = useState<ProductSummary[]>(initial.data);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [search, setSearch] = useState(query.q ?? "");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draft, setDraft] = useState<ProductQuery>(query);

  const go = (next: ProductQuery) => startNavigation(() => router.replace(`${pathname}${toSearch(next)}`, { scroll: false }));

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

  const filters = activeFilterCount(query);
  const { categories, countries } = initial.facets;

  return (
    <div className={cn("space-y-4 transition-opacity", navigating && "opacity-60")}>
      <form role="search" onSubmit={onSearch} className="relative">
        <label htmlFor="explore-q" className="sr-only">
          Search products or companies
        </label>
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-400" />
        <input
          id="explore-q"
          type="search"
          enterKeyHint="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tea, Dhaka Tea Co, food"
          className={cn(inputClass, "pl-11")}
        />
      </form>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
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
            {p.label}
          </Chip>
        ))}
        <Chip on={query.sort === "ending_soon" || !query.sort} onClick={() => go({ ...query, sort: DEFAULT_SORT })}>
          Ending soon
        </Chip>
        <Chip on={query.sort === "newest"} onClick={() => go({ ...query, sort: "newest" })}>
          Newest
        </Chip>
      </div>

      <p className="text-sm text-ink-500" aria-live="polite">
        {products.length === 0 ? "No products" : `${products.length}${cursor ? "+" : ""} products`}
        {query.q && <> for &ldquo;{query.q}&rdquo;</>}
      </p>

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
