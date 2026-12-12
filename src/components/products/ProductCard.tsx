import { currency } from "@/data/site";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";
import { categoryLabel, countriesText, estimateText, isFullyFunded } from "@/lib/browse/format";
import { roundCardText } from "@/lib/invest/round";
import type { ProductSummary } from "@/types/browse";
import { planLabels } from "./planLabels";
import { CompanyLogo, FundingBar, ProductImage } from "./Visuals";
import { TimeLeft } from "./TimeLeft";
import { WatchButton } from "./WatchButton";
import { NotifyButton } from "./NotifyButton";
import { OpensIn } from "./OpensIn";

/** A product in a list: Home, Explore, Watchlist and a company's live campaigns. */
export function ProductCard({ product }: { product: ProductSummary }) {
  const estimate = product.funding ? roundCardText(product.funding) : estimateText(product.estimate);
  const href = `/app/products/${product.slug}`;
  const comingSoon = product.campaign.status === "scheduled";
  const inProgress = product.campaign.status === "closed" || product.campaign.status === "completed";

  return (
    <article className="relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-sand-200 bg-surface transition-colors hover:border-navy-300">
      {/* No picture, no grey box: on a phone the space is better spent on the numbers. */}
      {product.imageUrl && <ProductImage src={product.imageUrl} className="aspect-[16/9] w-full" />}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start gap-3">
          <CompanyLogo name={product.company.name} logoUrl={product.company.logoUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[15px] font-semibold text-ink-900">
              {/* The whole card opens the product; the save button sits above this link. */}
              <Link href={href} className="after:absolute after:inset-0">
                {product.name}
              </Link>
            </h3>
            <p className="truncate text-[13px] text-ink-500 sm:text-xs">
              {product.company.name} · {countriesText(product.company.countries, 1)}
            </p>
          </div>
          <WatchButton
            slug={product.slug}
            name={product.name}
            watched={product.watched}
            className="relative z-10 -mt-2 -mr-2"
          />
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px] sm:text-xs">
          <div>
            <dt className="text-ink-500">{product.funding ? "Funding round" : "Estimated return"}</dt>
            <dd className="tabular mt-0.5 text-sm font-semibold text-ink-900">{estimate ?? "Not yet"}</dd>
          </div>
          <div>
            <dt className="text-ink-500">Sold in 30 days</dt>
            <dd className="tabular mt-0.5 text-sm font-semibold text-ink-900">
              {/* "0" reads as a product nobody wants; a new one simply hasn't sold yet. */}
              {product.unitsSold30d > 0 ? product.unitsSold30d.toLocaleString(currency.locale) : "None yet"}
            </dd>
          </div>
        </dl>

        <div className="mt-4">
          <FundingBar campaign={product.campaign} compact />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-500 sm:text-xs">
          {/* Full: no space to invest until investments pay out, so say so before anyone taps in. */}
          {comingSoon && <span className="rounded-full bg-navy-900 px-2 py-0.5 font-medium text-white">Coming soon</span>}
          {inProgress && <span className="rounded-full bg-sand-100 px-2 py-0.5 font-medium text-ink-700">In progress</span>}
          {!comingSoon && !inProgress && isFullyFunded(product.campaign) && <span className="rounded-full bg-green-200 px-2 py-0.5 font-medium text-green-800">Fully funded</span>}
          {comingSoon ? <OpensIn startsAt={product.campaign.startsAt} className="font-semibold text-ink-900" /> : !inProgress && <TimeLeft endsAt={product.campaign.endsAt} />}
          <span aria-hidden="true">·</span>
          <span>{categoryLabel(product.category)}</span>
          {product.plans.map((p) => (
            <span
              key={p}
              className={cn(
                "rounded-full px-2 py-0.5 font-medium",
                p === "high_risk" ? "bg-caution-50 text-caution-700" : "bg-navy-50 text-navy-700",
              )}
            >
              {planLabels[p]}
            </span>
          ))}
        </div>
        {comingSoon && <NotifyButton slug={product.slug} name={product.name} watched={product.watched} className="relative z-10 mt-3 w-full" />}
      </div>
    </article>
  );
}

/** Cards in a responsive grid: one column on phones, two at md, three at xl. */
export function ProductGrid({ products }: { products: ProductSummary[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {products.map((p) => (
        <ProductCard key={p.slug} product={p} />
      ))}
    </div>
  );
}
