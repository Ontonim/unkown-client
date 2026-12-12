import { currency } from "@/data/site";
import { categoryLabel, countriesText } from "@/lib/browse/format";
import { percentText } from "@/lib/invest/round";
import { planLabels } from "@/components/products/planLabels";
import { formatCents, formatShortDate } from "@/lib/utils/format";
import type { CompanyDetail } from "@/types/browse";
import { BackLink } from "@/components/app-shell/BackLink";
import { ProductGrid } from "@/components/products/ProductCard";
import { CompanyLogo } from "@/components/products/Visuals";
import { CompanyContact, CompanyDocuments, CompanyFacts, Leadership, TrustChecks } from "./CompanyTrust";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

function Figure({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="py-1">
      <dt className="text-xs text-ink-500">{label}</dt>
      <dd className={value ? "tabular mt-0.5 text-lg font-semibold text-ink-900" : "mt-0.5 text-sm text-ink-400"}>{value ?? "Not reported"}</dd>
    </div>
  );
}

const monthLabel = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return new Intl.DateTimeFormat(currency.locale, { month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(y, (m || 1) - 1, 1)));
};

/** Twelve months of revenue as bars, with the months under them. */
function RevenueBars({ company }: { company: CompanyDetail }) {
  const points = company.revenue12m;
  if (points.length === 0) return <p className="text-sm text-ink-500">No revenue reported yet.</p>;
  const max = Math.max(1, ...points.map((p) => p.revenueCents));
  const last = points.at(-1)!;
  return (
    <figure>
      <figcaption className="text-sm text-ink-500">
        Last month <span className="tabular font-semibold text-ink-900">{formatCents(last.revenueCents, company.currency)}</span>
      </figcaption>
      <div className="mt-3 flex h-28 items-end gap-1" aria-hidden="true">
        {points.map((p, i) => (
          <span key={`${p.month}-${i}`} className="block flex-1 rounded-t-sm bg-navy-200 last:bg-navy-900" style={{ height: `${Math.max(3, (p.revenueCents / max) * 100)}%` }} />
        ))}
      </div>
      <div className="mt-1 flex gap-1 text-[10px] text-ink-400" aria-hidden="true">
        {points.map((p, i) => (
          <span key={`${p.month}-${i}`} className="flex-1 text-center">
            {i % 3 === points.length % 3 ? monthLabel(p.month) : ""}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Revenue by month</caption>
        <tbody>
          {points.map((p, i) => (
            <tr key={`${p.month}-${i}`}>
              <th scope="row">{p.month}</th>
              <td>{formatCents(p.revenueCents, company.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function resultOf(row: CompanyDetail["trackRecord"][number]) {
  const diff = row.actualPercent - row.estimatedPercent;
  if (Math.abs(diff) < 0.05) return { label: "On target", tone: "bg-sand-100 text-ink-700" };
  return diff > 0 ? { label: "Above", tone: "bg-success-50 text-success-700" } : { label: "Below", tone: "bg-caution-50 text-caution-700" };
}

/** The company profile (flow F3): who they are, how big, what is open now, and how past rounds paid. */
export function CompanyView({ company }: { company: CompanyDetail }) {
  const money = (c: number | null) => (c === null ? null : formatCents(c, company.currency));

  return (
    <div className="space-y-8">
      <div>
        <BackLink fallback="/app/explore" />
        <header className="mt-2 flex items-start gap-4">
          <CompanyLogo name={company.name} logoUrl={company.logoUrl} size="lg" />
          <div className="min-w-0">
            {/* The badge sits beside the heading, not inside it, so the heading reads as just the name. */}
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink-900">{company.name}</h1>
              {company.verified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2 py-0.5 text-xs font-semibold text-success-700">
                  <Icon name="shield" className="size-3.5" />
                  Verified
                </span>
              )}
            </div>
            {company.tagline && <p className="mt-1 text-[15px] text-ink-700">{company.tagline}</p>}
            <p className="mt-1 text-sm text-ink-500">
              {categoryLabel(company.category)}
              {company.foundedYear && <> · Founded {company.foundedYear}</>}
            </p>
            <p className="mt-0.5 text-sm text-ink-500">
              {company.address.city && <>Based in {company.address.city} · </>}
              Operates in {countriesText(company.countries, 4)}
            </p>
          </div>
        </header>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-y border-sand-200 py-4 sm:grid-cols-4">
        <Figure label="Valuation" value={money(company.valuationCents)} />
        <Figure label="Daily revenue" value={money(company.dailyRevenueCents)} />
        <Figure label="Paid to investors" value={money(company.paidToInvestorsCents)} />
        <Figure label="Investors" value={company.investorCount.toLocaleString(currency.locale)} />
      </dl>

      <TrustChecks company={company} />

      <section aria-labelledby="about-title" className="space-y-3">
        <h2 id="about-title" className="text-lg font-semibold text-ink-900">About</h2>
        <p className="text-[15px] leading-relaxed whitespace-pre-line text-ink-700">{company.about}</p>
        <CompanyFacts company={company} />
      </section>

      <Leadership company={company} />

      <CompanyContact company={company} />

      <section aria-labelledby="revenue-title" className="rounded-2xl border border-sand-200 p-4">
        <h2 id="revenue-title" className="text-sm font-semibold text-ink-900">Revenue over 12 months</h2>
        <div className="mt-2">
          <RevenueBars company={company} />
        </div>
      </section>

      <section aria-labelledby="live-title" className="space-y-3">
        <h2 id="live-title" className="text-lg font-semibold text-ink-900">Open, coming soon and in progress</h2>
        {company.liveCampaigns.length > 0 ? (
          <ProductGrid products={company.liveCampaigns} />
        ) : (
          <p className="text-sm text-ink-500">Nothing open right now.</p>
        )}
      </section>

      {company.pastRounds.length > 0 && (
        <section aria-labelledby="past-title" className="space-y-3">
          <h2 id="past-title" className="text-lg font-semibold text-ink-900">Past rounds</h2>
          <ul className="divide-y divide-sand-200 rounded-2xl border border-sand-200">
            {company.pastRounds.map((r) => (
              <li key={`${r.productName}-${r.closedAt}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
                <span>
                  <span className="block font-medium text-ink-900">{r.productName}</span>
                  <span className="block text-xs text-ink-500">
                    {planLabels[r.plan]} · finished {formatShortDate(r.closedAt)} · raised {formatCents(r.raisedCents, company.currency)}
                  </span>
                </span>
                <span className="tabular text-ink-500">
                  {r.actualPercent === null ? "Paid per slot" : <>Paid <span className="font-semibold text-ink-900">{percentText(r.actualPercent, true)}</span></>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <CompanyDocuments company={company} />

      <section aria-labelledby="track-title" className="space-y-3">
        <h2 id="track-title" className="text-lg font-semibold text-ink-900">Track record</h2>
        <p className="text-sm text-ink-500">What each past round estimated, and what investors were actually paid after fees.</p>
        {company.trackRecord.length === 0 ? (
          <p className="rounded-xl bg-sand-50 px-4 py-3 text-sm text-ink-700">No finished rounds yet, so there is no track record to show.</p>
        ) : (
          <ul className="divide-y divide-sand-200 rounded-2xl border border-sand-200">
            {company.trackRecord.map((row) => {
              const result = resultOf(row);
              return (
                <li key={`${row.productName}-${row.round}-${row.closedAt}`} className="grid grid-cols-2 gap-x-4 gap-y-1 px-4 py-3 text-sm sm:grid-cols-[1.5fr_1fr_1fr_1fr_auto] sm:items-center">
                  <span className="col-span-2 sm:col-span-1">
                    <span className="block font-medium text-ink-900">{row.productName}, round {row.round}</span>
                    <span className="block text-xs text-ink-500">Closed {formatShortDate(row.closedAt)} · raised {formatCents(row.raisedCents, company.currency)}</span>
                  </span>
                  <span className="text-ink-500">Estimated <span className="tabular font-medium text-ink-900">{row.estimatedPercent}%</span></span>
                  <span className="text-ink-500">Paid <span className="tabular font-semibold text-ink-900">{row.actualPercent}%</span></span>
                  <span className="sm:col-span-2 sm:justify-self-end">
                    <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", result.tone)}>{result.label}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
