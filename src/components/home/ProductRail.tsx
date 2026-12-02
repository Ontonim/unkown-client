import { getProducts } from "@/lib/api/browse-data";
import { toSearch } from "@/lib/browse/query";
import type { ProductSort, ProductSummary } from "@/types/browse";
import Link from "next/link";
import { estimateText, fundedPercent } from "@/lib/browse/format";
import { ProductCard } from "@/components/products/ProductCard";
import { CompanyLogo } from "@/components/products/Visuals";
import { Skeleton } from "@/components/ui";
import { HomeSection } from "./HomeSection";

/**
 * A row of product cards. Phones swipe sideways (cards snap); from lg the
 * first three sit in a grid. "See all" opens Explore with the same order.
 */
export function ProductRow({ products }: { products: ProductSummary[] }) {
  return (
    <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0 [&>li:nth-child(n+4)]:lg:hidden">
      {products.map((p) => (
        <li key={p.slug} className="flex w-[78%] max-w-[320px] shrink-0 snap-start sm:w-[300px] lg:w-auto lg:max-w-none">
          <div className="flex w-full [&>article]:w-full">
            <ProductCard product={p} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Products as short rows, ranked: name, company, estimate and how funded.
 * Used where a quick comparison matters more than a card per product.
 */
export function ProductRows({ products }: { products: ProductSummary[] }) {
  return (
    <ol className="divide-y divide-sand-200 border-y border-sand-200">
      {products.map((p, i) => (
        <li key={p.slug}>
          <Link href={`/app/products/${p.slug}`} className="flex items-center gap-3 py-3 transition-colors hover:bg-pine-50/50">
            <span className="tabular w-4 shrink-0 text-sm text-ink-400">{i + 1}</span>
            <CompanyLogo name={p.company.name} logoUrl={p.company.logoUrl} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-medium text-ink-900">{p.name}</span>
              <span className="block truncate text-xs text-ink-500">{p.company.name}</span>
            </span>
            <span className="shrink-0 text-right">
              <span className="tabular block text-sm font-semibold text-ink-900">{estimateText(p.estimate) ?? "No estimate"}</span>
              <span className="tabular block text-xs text-ink-500">{fundedPercent(p.campaign)}% funded</span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

/**
 * A Home section listing products in one order from GET /products, as cards
 * or as ranked rows. Hidden when that list is empty or fails.
 */
export async function ProductRail({
  id,
  title,
  subtitle,
  sort,
  as = "cards",
}: {
  id: string;
  title: string;
  subtitle?: string;
  sort: ProductSort;
  as?: "cards" | "rows";
}) {
  const res = await getProducts({ sort });
  if (!res.ok || res.data.data.length === 0) return null;
  return (
    <HomeSection id={id} title={title} subtitle={subtitle} href={`/app/explore${toSearch({ sort })}`}>
      {as === "rows" ? <ProductRows products={res.data.data.slice(0, 5)} /> : <ProductRow products={res.data.data.slice(0, 6)} />}
    </HomeSection>
  );
}

export function ProductRailSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-6 w-48" />
      <div className="flex gap-3 overflow-hidden lg:grid lg:grid-cols-3 lg:gap-4">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-64 w-[78%] max-w-[320px] shrink-0 rounded-2xl sm:w-[300px] lg:w-auto lg:max-w-none" />
        ))}
      </div>
    </div>
  );
}
