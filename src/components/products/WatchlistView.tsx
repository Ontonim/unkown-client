"use client";

import { useWatchlist } from "@/hooks/browse/useBrowseScreens";
import type { Page, ProductSummary } from "@/types/browse";
import { ProductGrid } from "./ProductCard";

/** Saved products, 20 at a time, with Load more at the end (endpoint 32a). */
export function WatchlistView({ initial }: { initial: Page<ProductSummary> }) {
  const { products, cursor, moreError, pending, onMore } = useWatchlist(initial);

  return (
    <div className="space-y-4">
      <ProductGrid products={products} />
      {cursor && (
        <div className="pt-2">
          {moreError && (
            <p role="alert" className="mb-2 text-center text-[13px] font-medium text-danger-700">
              {moreError}
            </p>
          )}
          <button
            type="button"
            onClick={onMore}
            disabled={pending}
            className="h-12 w-full rounded-full border border-ink-900/20 text-sm font-semibold text-ink-900 hover:border-ink-900 disabled:opacity-70"
          >
            {pending ? "Loading…" : "Load more"}
          </button>
        </div>
      )}
    </div>
  );
}
