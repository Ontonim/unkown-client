import { currency } from "@/data/site";
import Link from "next/link";
import { categoryLabel, closedReason, countriesText, type ProductTabId } from "@/lib/browse/format";
import { identityPathFor } from "@/lib/account/account";
import { IDENTITY_PATH } from "@/lib/kyc/steps";
import { formatCents } from "@/lib/utils/format";
import type { KycStatus } from "@/types/auth";
import type { ProductDetail, UnitValueSeries } from "@/types/browse";
import { BackLink } from "@/components/app-shell/BackLink";
import { BrandPanel, PanelEyebrow } from "@/components/app-shell/BrandPanel";
import { ButtonLink, StickyActionBar } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import type { Plan } from "@/types/investment";
import { planLabels } from "./planLabels";
import { LiveFunding } from "./LiveFunding";
import { RoundCard } from "./RoundCard";
import { ProductTabs } from "./ProductTabs";
import { UnitValueChart } from "./UnitValueChart";
import { CompanyLogo, ProductImage } from "./Visuals";
import { WatchButton } from "./WatchButton";
import { Gallery } from "./Gallery";
import { NotifyButton } from "./NotifyButton";
import { OpensIn } from "./OpensIn";

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="py-1">
      <dt className="text-xs text-ink-500">{label}</dt>
      <dd className="tabular mt-0.5 text-lg font-semibold text-ink-900">{value}</dd>
    </div>
  );
}

/** The line under Invest: the smallest amount, and what can go wrong with this plan. */
function riskLine(product: ProductDetail): string {
  const round = product.funding;
  if (round?.plan === "low_risk") return "Backed by our reserve fund";
  if (round?.plan === "high_risk") return "You can lose everything you put in";
  return "Capital at risk";
}

/** The main action, or why there is none: closed, full, or identity check first. */
function InvestAction({ product, kycStatus, dark = false }: { product: ProductDetail; kycStatus: KycStatus; dark?: boolean }) {
  const reason = closedReason(product);
  const note = dark ? "text-center text-xs text-navy-100" : "text-center text-xs text-ink-500";
  if (product.campaign.status === "scheduled")
    return (
      <>
        <p className={cn("rounded-full px-5 py-3 text-center text-sm font-semibold", dark ? "bg-white/10 text-white" : "bg-sand-100 text-ink-900")}>
          Coming soon · <OpensIn startsAt={product.campaign.startsAt} />
        </p>
        <NotifyButton slug={product.slug} name={product.name} watched={product.watched} dark={dark} className="w-full" />
        <p className={note}>We&apos;ll notify you in the app the moment it opens.</p>
      </>
    );
  if (reason)
    return (
      <p className={cn("rounded-full px-5 py-3 text-center text-sm font-medium", dark ? "bg-white/10 text-white" : "bg-sand-100 text-ink-700")}>{reason}</p>
    );
  if (kycStatus !== "approved") {
    return (
      <>
        <ButtonLink href={kycStatus === "pending" ? IDENTITY_PATH : identityPathFor(product.slug)} size="lg" variant={dark ? "accent" : "primary"}>
          {kycStatus === "pending" ? "Identity check in progress" : "Verify your identity to invest"}
        </ButtonLink>
        <p className={note}>{riskLine(product)}</p>
      </>
    );
  }
  return (
    <>
      <ButtonLink href={`/app/products/${product.slug}/invest`} size="lg" variant={dark ? "accent" : "primary"} arrow>
        Invest now
      </ButtonLink>
      <p className={note}>
        From {formatCents(product.limits.minInvestmentCents, product.campaign.currency)} · {riskLine(product)}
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
  // Only what the company reported: a grid of "Not reported" says nothing and adds doubt.
  const metrics = [
    { label: "Sold in 30 days", value: count(m.unitsSold30d) },
    { label: "Revenue in 30 days", value: money(m.revenue30dCents) },
    { label: "Stock in market", value: m.stockInMarket === null ? null : `${count(m.stockInMarket)} pcs` },
    { label: "Profit margin", value: m.marginPercent === null ? null : `${m.marginPercent}%` },
  ].filter((x): x is { label: string; value: string } => x.value !== null);
  // With a gallery the same picture would show twice.
  const gallery = product.images.length > 0;

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10">
      <div className="min-w-0">
        <div className="flex items-center justify-between">
          <BackLink fallback="/app/explore" />
          <WatchButton slug={product.slug} name={product.name} watched={product.watched} />
        </div>

        <header className="mt-2 flex items-start gap-4">
          {!gallery && <ProductImage src={product.imageUrl} name={product.name} className="size-20 shrink-0 rounded-2xl sm:size-24" />}
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink-900">{product.name}</h1>
            <Link
              href={`/app/companies/${product.company.slug}`}
              className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-navy-700 underline-offset-4 hover:underline"
            >
              <CompanyLogo name={product.company.name} logoUrl={product.company.logoUrl} size="sm" />
              {product.company.name}
            </Link>
            <p className="mt-1 text-sm text-ink-500">
              {categoryLabel(product.category)} · {countriesText(product.company.countries)}
            </p>
          </div>
        </header>
        <Gallery images={product.images} name={product.name} />

        {metrics.length > 0 && (
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-y border-sand-200 py-4 sm:grid-cols-4">
            {metrics.map((x) => (
              <Metric key={x.label} label={x.label} value={x.value} />
            ))}
          </dl>
        )}

        {/* Unit value belongs to the classic model; a round has none. */}
        {!product.funding && (
          <div className="mt-5">
            <UnitValueChart slug={product.slug} initial={unitValue} live={product.live} />
          </div>
        )}

        {/* Funding on phones; on desktop it sits in the right column. */}
        <BrandPanel className="mt-5 rounded-3xl lg:hidden">
          <section aria-label="Funding" className="p-5">
            <LiveFunding initial={product} where="phone" />
          </section>
        </BrandPanel>

        {product.funding ? <RoundCard product={product} round={product.funding} /> : <PlanOptions product={product} />}

        <div className="mt-6">
          <ProductTabs product={product} canAsk={kycStatus === "approved"} initialTab={initialTab} />
        </div>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <BrandPanel className="hidden rounded-3xl lg:block">
          <section aria-label="Funding" className="space-y-5 p-6">
            <PanelEyebrow>Invest in this product</PanelEyebrow>
            <LiveFunding initial={product} where="desktop" />
            <div className="flex flex-col gap-2">
              <InvestAction product={product} kycStatus={kycStatus} dark />
            </div>
          </section>
        </BrandPanel>
        {/* Phones: the action stays in the thumb zone at the bottom of the screen. */}
        <div className="lg:hidden">
          <StickyActionBar>
            <InvestAction product={product} kycStatus={kycStatus} />
          </StickyActionBar>
        </div>
      </aside>
    </div>
  );
}

const planInfo: Record<Plan, { points: string[] }> = {
  low_risk: {
    points: ["Your money is locked for 7 or 15 days", "It comes back to your wallet with any profit when it unlocks", "You choose the lock when you invest"],
  },
  high_risk: {
    points: ["Runs for 24 hours", "Pays out to your wallet with a profit or a loss", "Higher possible return, and a real chance of loss"],
  },
};

/** The plans this product offers, side by side, so the investor knows the choice before tapping Invest. */
function PlanOptions({ product }: { product: ProductDetail }) {
  if (product.plans.length === 0) return null;
  return (
    <section aria-labelledby="plans-title" className="mt-8">
      <h2 id="plans-title" className="text-lg font-semibold text-ink-900">
        {product.plans.length > 1 ? "Two ways to invest" : "How this investment works"}
      </h2>
      <ul className={cn("mt-3 grid gap-5", product.plans.length > 1 && "sm:grid-cols-2")}>
        {product.plans.map((p) => {
          const high = p === "high_risk";
          return (
            <li key={p} className={cn("border-l-2 pl-4", high ? "border-caution-400" : "border-navy-500")}>
              <p className="text-[15px] font-semibold text-ink-900">{planLabels[p]}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-700">{planInfo[p].points.join(". ")}.</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
