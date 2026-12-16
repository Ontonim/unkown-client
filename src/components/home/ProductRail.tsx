import { getProducts } from "@/lib/api/browse-data";
import { toSearch } from "@/lib/browse/query";
import type { ProductSort, ProductSummary } from "@/types/browse";
import Link from "next/link";
import { estimateText, fundedPercent } from "@/lib/browse/format";
import { roundCardText } from "@/lib/invest/round";
import { CompactProductCard } from "@/components/products/ProductCard";
import { CompanyLogo } from "@/components/products/Visuals";
import { Skeleton } from "@/components/ui";
import { planLabels } from "@/components/products/planLabels";
import { pickHomeSections } from "@/lib/browse/home-sections";
import { cn } from "@/lib/utils/cn";
import { HomeSection } from "./HomeSection";

/**
 * A row of compact product cards. Phones swipe sideways (cards snap); from lg the
 * first three sit in a grid. With fewer than three, desktop shows them as
 * rows instead, so one card doesn't sit alone in a three-column grid.
 */
export function ProductRow({ products }: { products: ProductSummary[] }) {
  const few = products.length < 3;
  return (
    <>
      <ul
        className={cn(
          "-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0 [&>li:nth-child(n+4)]:lg:hidden",
          few && "lg:hidden",
        )}
      >
        {products.map((p) => (
          <li key={p.slug} className="flex w-[86%] max-w-[360px] shrink-0 snap-start sm:w-[340px] lg:w-auto lg:max-w-none">
            <div className="flex w-full [&>article]:w-full">
              <CompactProductCard product={p} />
            </div>
          </li>
        ))}
      </ul>
      {few && (
        <div className="hidden lg:block">
          <ProductRows products={products} ranked={false} />
        </div>
      )}
    </>
  );
}

/**
 * Products as short rows: name, company and plan, estimate and how funded.
 * Ranked lists number them; used where a quick comparison matters more than
 * a card per product.
 */
export function ProductRows({ products, ranked = true }: { products: ProductSummary[]; ranked?: boolean }) {
  const List = ranked ? "ol" : "ul";
  return (
    <List className="divide-y divide-sand-200 border-y border-sand-200">
      {products.map((p, i) => (
        <li key={p.slug}>
          <Link href={`/app/products/${p.slug}`} className="flex items-center gap-3 py-3 transition-colors hover:bg-navy-50/50">
            {ranked && <span className="tabular w-4 shrink-0 text-sm text-ink-400">{i + 1}</span>}
            <CompanyLogo name={p.company.name} logoUrl={p.company.logoUrl} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-medium text-ink-900">{p.name}</span>
              <span className="block truncate text-[13px] text-ink-500 sm:text-xs">
                {p.company.name}
                {p.plans.map((plan) => (
                  <span key={plan} className={plan === "high_risk" ? "text-caution-700" : undefined}>
                    {" · "}
                    {planLabels[plan]}
                  </span>
                ))}
              </span>
            </span>
            <span className="shrink-0 text-right">
              <span className="tabular block text-sm font-semibold text-ink-900">{p.funding ? roundCardText(p.funding) : (estimateText(p.estimate) ?? "No estimate")}</span>
              <span className="tabular block text-[13px] text-ink-500 sm:text-xs">{fundedPercent(p.campaign)}% funded</span>
            </span>
          </Link>
        </li>
      ))}
    </List>
  );
}

/**
 * Home's product sections below "Picked for you": Closing soon, Most popular,
 * Highest estimates and Just added. All four lists are read together so a
 * small catalogue is shown once rather than in every section
 * (src/lib/browse/home-sections.ts). Each section hides when it has nothing new.
 */
export async function HomeProductSections({ alreadyShown }: { alreadyShown: string[] }) {
  const sorts: ProductSort[] = ["ending_soon", "most_funded", "highest_estimate", "newest"];
  const [closing, funded, estimate, newest] = (await Promise.all(sorts.map((sort) => getProducts({ sort })))).map((res) =>
    res.ok ? res.data.data : [],
  );
  const s = pickHomeSections({ closing, funded, estimate, newest }, alreadyShown);
  const seeAll = (sort: ProductSort) => `/app/explore${toSearch({ sort })}`;

  return (
    <>
      {s.closing && (
        <HomeSection id="closing-title" title="Closing soon" href={seeAll("ending_soon")}>
          <ProductRow products={s.closing} />
        </HomeSection>
      )}

      {(s.funded || s.estimate) && (
        // Two short ranked lists side by side on desktop: a change of pace from the card rows.
        <div className="grid gap-10 lg:grid-cols-2">
          {s.funded && (
            <HomeSection id="funded-title" title="Most popular" subtitle="by money raised" href={seeAll("most_funded")}>
              <ProductRows products={s.funded} />
            </HomeSection>
          )}
          {s.estimate && (
            <HomeSection id="estimate-title" title="Highest estimates" subtitle="not guaranteed" href={seeAll("highest_estimate")}>
              <ProductRows products={s.estimate} />
            </HomeSection>
          )}
        </div>
      )}

      {s.newest && (
        <HomeSection id="newest-title" title="Just added" href={seeAll("newest")}>
          <ProductRow products={s.newest} />
        </HomeSection>
      )}
    </>
  );
}

export function ProductRailSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-6 w-48" />
      <div className="flex gap-3 overflow-hidden lg:grid lg:grid-cols-3 lg:gap-4">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-80 w-[86%] max-w-[360px] shrink-0 rounded-3xl sm:w-[340px] lg:w-auto lg:max-w-none" />
        ))}
      </div>
    </div>
  );
}
