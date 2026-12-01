import { currency } from "@/data/site";
import Link from "next/link";
import { categoryLabel, closedReason, countriesText, estimateText, type ProductTabId } from "@/lib/browse/format";
import { identityPathFor } from "@/lib/account/account";
import { IDENTITY_PATH } from "@/lib/kyc/steps";
import { formatCents } from "@/lib/utils/format";
import type { KycStatus } from "@/types/auth";
import type { ProductDetail, UnitValueSeries } from "@/types/browse";
import { BackLink } from "@/components/app-shell/BackLink";
import { ButtonLink, Icon, StickyActionBar } from "@/components/ui";
import { ProductTabs } from "./ProductTabs";
import { TimeLeft } from "./TimeLeft";
import { UnitValueChart } from "./UnitValueChart";
import { CompanyLogo, FundingBar, ProductImage } from "./Visuals";
import { WatchButton } from "./WatchButton";

function Metric({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-xl bg-sand-50 p-3">
      <dt className="text-xs text-ink-500">{label}</dt>
      <dd className={value ? "tabular mt-1 text-[17px] font-semibold text-ink-900" : "mt-1 text-sm text-ink-400"}>
        {value ?? "Not reported"}
      </dd>
    </div>
  );
}

/** The main action, or why there is none: closed, full, or identity check first. */
function InvestAction({ product, kycStatus }: { product: ProductDetail; kycStatus: KycStatus }) {
  const reason = closedReason(product);
  if (reason) return <p className="rounded-full bg-sand-100 px-5 py-3 text-center text-sm font-medium text-ink-700">{reason}</p>;
  if (kycStatus !== "approved") {
    return (
      <>
        <ButtonLink href={kycStatus === "pending" ? IDENTITY_PATH : identityPathFor(product.slug)} size="lg">
          {kycStatus === "pending" ? "Identity check in progress" : "Verify your identity to invest"}
        </ButtonLink>
        <p className="text-center text-xs text-ink-500">Capital at risk</p>
      </>
    );
  }
  return (
    <>
      <ButtonLink href={`/app/products/${product.slug}/invest`} size="lg">
        Invest
      </ButtonLink>
      <p className="text-center text-xs text-ink-500">
        From {formatCents(product.limits.minInvestmentCents, product.campaign.currency)} · Capital at risk
      </p>
    </>
  );
}

/**
 * The product page (flow F3): what it is, whether it sells, how it has done,
 * and what could go wrong, in that order. Phones get one column with the
 * Invest button fixed at the bottom; desktop puts funding and Invest in a
 * sticky column on the right.
 */
export function ProductView({
  product,
  unitValue,
  kycStatus,
  initialTab,
}: {
  product: ProductDetail;
  unitValue: UnitValueSeries | null;
  kycStatus: KycStatus;
  /** The tab to open with, from `?tab=`: a company update notification opens Updates. */
  initialTab?: ProductTabId;
}) {
  const m = product.metrics;
  const money = (c: number | null) => (c === null ? null : formatCents(c, m.currency));
  const count = (n: number | null) => (n === null ? null : n.toLocaleString(currency.locale));
  const estimate = estimateText(product.estimate);

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10">
      <div className="min-w-0">
        <div className="flex items-center justify-between">
          <BackLink fallback="/app/explore" />
          <WatchButton slug={product.slug} name={product.name} watched={product.watched} />
        </div>

        <header className="mt-2 flex items-start gap-4">
          <ProductImage src={product.imageUrl} className="size-20 shrink-0 rounded-2xl sm:size-24" />
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink-900">{product.name}</h1>
            <Link
              href={`/app/companies/${product.company.slug}`}
              className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-pine-700 underline-offset-4 hover:underline"
            >
              <CompanyLogo name={product.company.name} logoUrl={product.company.logoUrl} size="sm" />
              {product.company.name}
            </Link>
            <p className="mt-1 text-sm text-ink-500">
              {categoryLabel(product.category)} · {countriesText(product.company.countries)}
            </p>
          </div>
        </header>

        <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Metric label="Sold in 30 days" value={count(m.unitsSold30d)} />
          <Metric label="Revenue in 30 days" value={money(m.revenue30dCents)} />
          <Metric label="Stock in market" value={m.stockInMarket === null ? null : `${count(m.stockInMarket)} pcs`} />
          <Metric label="Profit margin" value={m.marginPercent === null ? null : `${m.marginPercent}%`} />
        </dl>

        <div className="mt-5">
          <UnitValueChart slug={product.slug} initial={unitValue} live={product.live} />
        </div>

        {/* Funding on phones; on desktop it sits in the right column. */}
        <section aria-label="Funding" className="mt-5 rounded-2xl border border-sand-200 p-4 lg:hidden">
          <FundingSummary product={product} estimate={estimate} />
        </section>

        <div className="mt-6">
          <ProductTabs product={product} canAsk={kycStatus === "approved"} initialTab={initialTab} />
        </div>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <section aria-label="Funding" className="hidden rounded-2xl border border-sand-200 p-5 lg:block">
          <FundingSummary product={product} estimate={estimate} />
        </section>
        <StickyActionBar>
          <InvestAction product={product} kycStatus={kycStatus} />
        </StickyActionBar>
      </aside>
    </div>
  );
}

function FundingSummary({ product, estimate }: { product: ProductDetail; estimate: string | null }) {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs text-ink-500">Estimated return</p>
          <p className="tabular mt-0.5 text-lg font-semibold text-ink-900">{estimate ?? "Not yet"}</p>
          {product.estimate && (
            <p className="text-xs text-ink-500">
              {product.estimate.basis === "history_90d" ? "Based on the last 90 days." : "Company forecast."} Not guaranteed.
            </p>
          )}
        </div>
        <p className="flex items-center gap-1.5 text-xs text-ink-500">
          <Icon name="clock" className="size-4" />
          <TimeLeft endsAt={product.campaign.endsAt} />
        </p>
      </div>
      <FundingBar campaign={product.campaign} />
    </div>
  );
}
