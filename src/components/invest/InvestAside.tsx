import Link from "next/link";
import { estimateText, fundedPercent } from "@/lib/browse/format";
import { estimatePeriod } from "@/lib/invest/invest";
import { roundCardText } from "@/lib/invest/round";
import type { ProductDetail } from "@/types/browse";
import { Icon } from "@/components/ui";
import { TimeLeft } from "@/components/products/TimeLeft";
import { CompanyLogo } from "@/components/products/Visuals";

/**
 * Invest's side column on desktop: the product being invested in, kept in
 * view on every step. Phones show the short strip at the top of the form instead.
 */
export function InvestAside({ product }: { product: ProductDetail }) {
  const estimate = estimateText(product.estimate);
  const funded = fundedPercent(product.campaign);
  return (
    <section aria-label="The product" className="rounded-2xl border border-sand-200 bg-white p-5">
      <div className="flex items-center gap-3">
        <CompanyLogo name={product.company.name} logoUrl={product.company.logoUrl} size="md" />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold text-ink-900">{product.name}</p>
          <p className="truncate text-xs text-ink-500">{product.company.name}</p>
        </div>
      </div>
      <dl className="mt-4 divide-y divide-sand-200 border-y border-sand-200 text-sm">
        {product.funding && (
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-ink-500">Funding round</dt>
            <dd className="tabular font-semibold text-navy-700">{roundCardText(product.funding)}</dd>
          </div>
        )}
        {estimate && (
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-ink-500">Est. return {estimatePeriod(product.plans)}</dt>
            <dd className="tabular font-semibold text-navy-700">{estimate}</dd>
          </div>
        )}
        <div className="flex items-baseline justify-between gap-4 py-2.5">
          <dt className="text-ink-500">Funded</dt>
          <dd className="tabular font-medium text-ink-900">{funded}%</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4 py-2.5">
          <dt className="text-ink-500">Round</dt>
          <dd className="tabular font-medium text-ink-900">
            <TimeLeft endsAt={product.campaign.endsAt} />
          </dd>
        </div>
      </dl>
      <Link
        href={`/app/products/${encodeURIComponent(product.slug)}`}
        className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-navy-700 hover:text-navy-900"
      >
        See product details
        <Icon name="arrowRight" className="size-4" />
      </Link>
    </section>
  );
}
