import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOpportunities, getOpportunity } from "@/actions/public/opportunities";
import { payoutFeePercent } from "@/data/site";
import { formatMoney } from "@/lib/utils/format";
import { CompanyMark, DealCard, FundingBar, RiskBadge } from "@/components/opportunities/DealCard";
import { RiskNote } from "@/components/shared/RiskNote";
import { Icon, ButtonLink, Card, Container, Section } from "@/components/ui";

export async function generateStaticParams() {
  const { deals } = await getOpportunities();
  // Cache Components fails the build on an empty list, so with no open listings build one page that answers "not found".
  if (deals.length === 0) return [{ slug: "none" }];
  return deals.map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: PageProps<"/opportunities/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const deal = await getOpportunity(slug);
  if (!deal) return { title: "Listing not found" };
  return { title: `${deal.name} — ${deal.sector}`, description: deal.summary };
}

const lockedDocs = [
  "Diligence report",
  "Audited financial statements",
  "Bank statements (6 months)",
  "Cap table and share register",
  "Investment agreement",
];

export default async function DealPage({ params }: PageProps<"/opportunities/[slug]">) {
  const { slug } = await params;
  // Server actions → GET /opportunities/{slug} and GET /opportunities (sample data until API_BASE_URL is set).
  const [deal, { deals }] = await Promise.all([getOpportunity(slug), getOpportunities()]);
  if (!deal) notFound();

  const related = deals.filter((d) => d.slug !== deal.slug).slice(0, 3);
  const keyTerms = [
    ["Instrument", deal.instrument],
    ["Projected return", `${deal.projectedReturn} p.a.`],
    ["Term", deal.term],
    ["Minimum investment", formatMoney(deal.minInvestment)],
    ["Target raise", formatMoney(deal.targetRaise)],
    ["Platform fee", `${payoutFeePercent}% of profit`],
  ];

  return (
    <>
      <section className="border-b border-sand-200 pt-8 pb-10 sm:pt-12 sm:pb-14">
        <Container>
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink-500">
              <li className="flex items-center gap-1.5">
                <Link href="/" className="inline-flex min-h-6 items-center hover:text-navy-700">Home</Link>
                <Icon name="chevronRight" className="size-3.5 text-ink-400" />
              </li>
              <li className="flex items-center gap-1.5">
                <Link href="/opportunities" className="inline-flex min-h-6 items-center hover:text-navy-700">Opportunities</Link>
                <Icon name="chevronRight" className="size-3.5 text-ink-400" />
              </li>
              <li aria-current="page" className="font-medium text-ink-900">{deal.name}</li>
            </ol>
          </nav>

          <div className="mt-8 flex flex-col gap-6 animate-fade-in md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-5">
              <CompanyMark initials={deal.initials} size="lg" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="display text-4xl sm:text-5xl">{deal.name}</h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2.5 py-1 text-xs font-semibold text-success-700">
                    <Icon name="shield" className="size-3.5" />
                    Verified
                  </span>
                </div>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-500">
                  <span className="flex items-center gap-1"><Icon name="briefcase" className="size-4" />{deal.sector}</span>
                  <span className="flex items-center gap-1"><Icon name="pin" className="size-4" />{deal.location}</span>
                  <span className="flex items-center gap-1"><Icon name="calendar" className="size-4" />Founded {deal.founded}</span>
                  <span className="flex items-center gap-1"><Icon name="users" className="size-4" />{deal.employees.toLocaleString("en-US")} staff</span>
                </p>
              </div>
            </div>
            <RiskBadge risk={deal.risk} />
          </div>
        </Container>
      </section>

      <Section className="pt-10 sm:pt-12 lg:pt-14">
        <Container className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_380px] lg:gap-10">
          <div className="min-w-0 space-y-6">
            <Card className="p-6 sm:p-8">
              <h2 className="text-xl font-semibold">Overview</h2>
              <p className="mt-3 leading-relaxed text-ink-700">{deal.overview}</p>
              <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-sand-200 pt-6 sm:grid-cols-4">
                {deal.financials.map((f) => (
                  <div key={f.label}>
                    <dt className="text-xs text-ink-500">{f.label}</dt>
                    <dd className="mt-1 text-lg font-semibold text-ink-900 tabular">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </Card>

            <div className="grid gap-6 md:grid-cols-2">
              <Card className="p-6 sm:p-8">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <Icon name="sparkle" className="size-5 text-success-500" />
                  Investment highlights
                </h2>
                <ul className="mt-4 space-y-3 text-sm text-ink-700">
                  {deal.highlights.map((h) => (
                    <li key={h} className="flex gap-2.5">
                      <Icon name="check" className="mt-0.5 size-4 shrink-0 text-success-500" strokeWidth={2.4} />
                      {h}
                    </li>
                  ))}
                </ul>
              </Card>
              <Card className="p-6 sm:p-8">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <Icon name="alert" className="size-5 text-caution-700" />
                  Key risks we found
                </h2>
                <ul className="mt-4 space-y-3 text-sm text-ink-700">
                  {deal.risks.map((r) => (
                    <li key={r} className="flex gap-2.5">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-caution-700" aria-hidden="true" />
                      {r}
                    </li>
                  ))}
                </ul>
              </Card>
            </div>

            <Card className="p-6 sm:p-8">
              <h2 className="text-xl font-semibold">Use of funds</h2>
              <div className="mt-5 flex h-3 overflow-hidden rounded-full" aria-hidden="true">
                {deal.useOfFunds.map((u, i) => (
                  <div
                    key={u.label}
                    className={["bg-navy-800", "bg-navy-500", "bg-green-400", "bg-navy-300"][i % 4]}
                    style={{ width: `${u.percent}%` }}
                  />
                ))}
              </div>
              <ul className="mt-5 grid gap-3 sm:grid-cols-3">
                {deal.useOfFunds.map((u, i) => (
                  <li key={u.label} className="flex items-start gap-2.5 text-sm">
                    <span
                      className={`mt-1 size-2.5 shrink-0 rounded-sm ${["bg-navy-800", "bg-navy-500", "bg-green-400", "bg-navy-300"][i % 4]}`}
                      aria-hidden="true"
                    />
                    <span>
                      <span className="block font-semibold text-ink-900 tabular">{u.percent}%</span>
                      <span className="text-ink-500">{u.label}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">Data room</h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sand-100 px-3 py-1 text-xs font-medium text-ink-700">
                  <Icon name="lock" className="size-3.5" />
                  Verified investors only
                </span>
              </div>
              <ul className="mt-5 divide-y divide-sand-200">
                {lockedDocs.map((d) => (
                  <li key={d} className="flex items-center justify-between gap-4 py-3.5">
                    <span className="flex items-center gap-3 text-sm text-ink-900">
                      <Icon name="document" className="size-4 text-green-500" />
                      {d}
                    </span>
                    <Icon name="lock" className="size-4 text-ink-400" />
                  </li>
                ))}
              </ul>
              <ButtonLink href="/register" variant="secondary" className="mt-6">
                Verify to unlock documents
              </ButtonLink>
            </Card>
          </div>

          {/* Sticky investment panel */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <Card className="overflow-hidden shadow-lift">
              <div className="p-6">
                <FundingBar deal={deal} label />
                <div className="mt-4 flex justify-between text-sm text-ink-500">
                  <span className="flex items-center gap-1.5"><Icon name="users" className="size-4" />{deal.investors} investors</span>
                  <span className="flex items-center gap-1.5"><Icon name="clock" className="size-4" />{deal.daysLeft} days left</span>
                </div>
              </div>
              <dl className="divide-y divide-sand-200 border-y border-sand-200 bg-sand-50 text-sm">
                {keyTerms.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 px-6 py-3">
                    <dt className="text-ink-500">{label}</dt>
                    <dd className="text-right font-semibold text-ink-900 tabular">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="space-y-3 p-6">
                <ButtonLink href="/register" size="lg" arrow className="w-full">
                  Invest in {deal.name.split(" ")[0]}
                </ButtonLink>
                <p className="text-center text-xs text-ink-500">Funds held in escrow until the round closes.</p>
              </div>
            </Card>
            <RiskNote className="mt-4" />
          </aside>
        </Container>
      </Section>

      <Section aria-labelledby="related-title" className="border-t border-sand-200 bg-sand-50">
        <Container>
          <div className="flex items-end justify-between gap-4">
            <h2 id="related-title" className="text-2xl font-semibold sm:text-3xl">Other open opportunities</h2>
            <Link href="/opportunities" className="hidden text-sm font-semibold text-navy-700 hover:text-navy-900 sm:block">
              View all
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {related.map((d) => (
              <DealCard key={d.slug} deal={d} />
            ))}
          </div>
        </Container>
      </Section>
    </>
  );
}
