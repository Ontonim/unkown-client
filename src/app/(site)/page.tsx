import type { CSSProperties } from "react";
import { getOpportunities } from "@/actions/public/opportunities";
import { getStats } from "@/actions/public/stats";
import { faqs } from "@/data/faqs";
import { brand, platformFeePercent, siteUrl, trustFacts } from "@/data/site";
import { formatNumber } from "@/lib/utils/format";
import { FaqAccordion } from "@/components/shared/FaqList";
import { FeaturedDeals } from "@/components/landing/FeaturedDeals";
import { StatsBar } from "@/components/landing/StatsBar";
import { AfterYouInvest } from "@/components/landing/AfterYouInvest";
import { CtaBand } from "@/components/shared/CtaBand";
import { HomeHero } from "@/components/landing/HomeHero";
import { JsonLd } from "@/components/shared/JsonLd";
import { MoneyFlow } from "@/components/landing/MoneyFlow";
import { KeyRisks } from "@/components/landing/KeyRisks";
import { Testimonials } from "@/components/landing/Testimonials";
import { Icon, type IconName, ButtonLink, Container, Eyebrow, Index, Section, SectionHeading, TextLink } from "@/components/ui";

const moneySteps = [
  { title: "You add money", body: "In USDT or USDC, into segregated escrow in your name, never into our own accounts." },
  { title: "We invest it abroad", body: "In a vetted business you choose, together with other investors, under one agreement." },
  { title: "The business pays profit", body: "As agreed up front: a share of profit or revenue, note repayments or dividends." },
  { title: `We keep ${platformFeePercent}% of the profit`, body: "Only of the profit, never of your money. No profit means no fee." },
  { title: "You get the rest", body: "Paid to your crypto wallet in USDT or USDC, with a statement for every payout." },
];

const feeLines = [
  ["Account opening", "None"],
  ["Monthly or custody fee", "None"],
  ["Commission when you invest", "None"],
  ["Fee if you make a loss", "None"],
  ["Fee on realised profit", `${platformFeePercent}%`],
];

const safeguards: { icon: IconName; title: string; body: string }[] = [
  { icon: "vault", title: "Segregated escrow", body: "Investor money is held by [Custodian], never in our operating accounts." },
  { icon: "fingerprint", title: "KYC on everyone", body: "Every investor, director and 10%+ shareholder is identity-checked." },
  { icon: "scale", title: "Independent committee", body: "Listings need a committee vote. Any independent member can veto." },
  { icon: "lock", title: "Bank-grade security", body: "Encryption in transit and at rest. Every account's phone is confirmed when it is opened." },
];

export default async function Home() {
  // Server actions → GET /opportunities and GET /stats (sample data until API_BASE_URL is set).
  const [{ deals }, stats] = await Promise.all([getOpportunities(), getStats()]);
  const diligenceStages = stats.diligenceStages;
  const total = diligenceStages[0].count;
  const listed = diligenceStages[diligenceStages.length - 1].count;
  const approval = total ? Math.round((listed / total) * 100) : 0;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FinancialService",
          name: brand.name,
          legalName: brand.legalName,
          url: siteUrl,
          email: brand.email,
          description: brand.tagline,
        }}
      />

      <HomeHero deal={deals[0]} stages={diligenceStages} />

      {/* Institutional facts + headline numbers */}
      <section aria-label="Regulation and scale" className="pt-16 sm:pt-20">
        <Container>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-4">
            {trustFacts.map((f) => (
              <div key={f.label} className="min-w-0">
                <dt className="label-mono text-ink-400">{f.label}</dt>
                <dd className="mt-1.5 truncate text-[15px] text-ink-900">{f.value}</dd>
              </div>
            ))}
          </dl>
          <StatsBar stats={stats.bar} className="mt-16 sm:mt-20" />
        </Container>
      </section>

      {/* The broker model: how money moves */}
      <MoneyFlow
        id="how"
        eyebrow="How it works"
        title="We invest for you,"
        accent="you keep the profit."
        body="Vestora is your broker. We put your money into vetted businesses abroad, collect what they pay and pass it to you after our fee."
        steps={moneySteps}
        highlight={3}
        example
        aside={
          <ButtonLink href="/how-it-works" variant="secondary" arrow className="reveal self-start md:self-auto">
            The full process
          </ButtonLink>
        }
      />

      {/* Featured opportunities */}
      <Section aria-labelledby="featured-title" className="border-y border-ink-900/10 bg-sand-50">
        <Container>
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <SectionHeading
              id="featured-title"
              eyebrow="Raising now"
              title="Open rounds,"
              accent="fully documented."
              body="Each listing shows our risk rating, the data room and our diligence report. Projected returns are estimates, not promises."
            />
            <ButtonLink href="/opportunities" variant="secondary" arrow className="reveal self-start md:self-auto">
              All {deals.length} opportunities
            </ButtonLink>
          </div>
          <div className="mt-12">
            <FeaturedDeals deals={deals} />
          </div>
        </Container>
      </Section>

      <AfterYouInvest />

      {/* Diligence funnel — dark */}
      <section aria-labelledby="diligence-title" className="bg-pine-950 text-pine-200">
        <Container className="grid grid-cols-1 gap-16 py-20 sm:py-28 lg:grid-cols-12 lg:gap-12 lg:py-32">
          <div className="reveal lg:col-span-5">
            <Eyebrow tone="light">Due diligence</Eyebrow>
            <p className="display mt-8 text-[7rem] text-lime-400 sm:text-[10rem] lg:text-[13rem]">
              {approval}%
            </p>
            <h2 id="diligence-title" className="display mt-4 max-w-md text-3xl text-white sm:text-4xl">
              of companies that apply are listed.
            </h2>
            <p className="mt-6 max-w-md leading-relaxed">
              Saying no is most of our job. Every application goes through five stages, and any one of them can end it.
            </p>
            <TextLink href="/due-diligence" tone="light" className="mt-10">
              See every check we run
            </TextLink>
          </div>

          <ol className="reveal self-end lg:col-span-6 lg:col-start-7">
            {diligenceStages.map((s, i) => {
              const last = i === diligenceStages.length - 1;
              return (
                <li key={s.title} className="border-t border-white/12 py-5 last:border-b">
                  <div className="flex items-baseline gap-4">
                    <span className="label-mono w-6 text-pine-300 tabular">{String(i + 1).padStart(2, "0")}</span>
                    <span className="flex-1 text-[15px] text-white">{s.title}</span>
                    <span className="label-mono hidden text-pine-300 tabular sm:inline">{s.duration}</span>
                    <span className="w-14 text-right text-[15px] text-white tabular">{formatNumber(s.count)}</span>
                  </div>
                  <div className="mt-3 ml-10 h-1 overflow-hidden rounded-full bg-white/8">
                    <div
                      className={last ? "grow-x h-full rounded-full bg-lime-400" : "grow-x h-full rounded-full bg-pine-300"}
                      style={{ width: `${Math.max((s.count / total) * 100, 4)}%`, "--i": i } as CSSProperties}
                    />
                  </div>
                </li>
              );
            })}
            <li className="label-mono pt-4 text-pine-300">Applications over the last 24 months</li>
          </ol>
        </Container>
      </section>

      {/* Fee — the one lime band on the page */}
      <section aria-labelledby="fee-title" className="bg-lime-400 text-pine-950">
        <Container className="grid grid-cols-1 gap-12 py-20 sm:py-28 lg:grid-cols-12 lg:items-end lg:gap-12 lg:py-32">
          <div className="reveal lg:col-span-6">
            <p className="label-mono inline-flex items-center gap-2">
              <span className="size-1.5 bg-pine-950" aria-hidden="true" />
              Fees
            </p>
            <p className="display mt-8 -mb-[0.1em] text-[7rem] sm:text-[10rem] lg:text-[14rem]">
              {platformFeePercent}%
            </p>
          </div>
          <div className="reveal self-end lg:col-span-6">
            <h2 id="fee-title" className="display text-[2rem] sm:text-5xl">
              of your realised profit.{" "}
              <span className="text-pine-950/70">That is the whole fee. We earn when you do.</span>
            </h2>
            <dl className="mt-10 border-t-2 border-pine-950">
              {feeLines.map(([label, value], i) => {
                const last = i === feeLines.length - 1;
                return (
                  <div
                    key={label}
                    className="flex items-baseline justify-between gap-4 border-b border-pine-950/15 py-4 text-[15px]"
                  >
                    <dt className={last ? "font-semibold" : "text-pine-950/80"}>{label}</dt>
                    <dd className={last ? "font-semibold tabular" : "label-mono text-pine-950/75"}>{value}</dd>
                  </div>
                );
              })}
            </dl>
            <ButtonLink href="/fees" arrow className="mt-10">
              Try the fee calculator
            </ButtonLink>
          </div>
        </Container>
      </section>

      <KeyRisks />

      {/* Safeguards */}
      <Section aria-labelledby="safety-title">
        <Container>
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <SectionHeading
              id="safety-title"
              eyebrow="Investor protection"
              title="Protected by structure,"
              accent="not by promises."
            />
            <ButtonLink href="/security" variant="secondary" arrow className="reveal self-start md:self-auto">
              How we protect you
            </ButtonLink>
          </div>
          <ul className="mt-16 grid grid-cols-1 border-t border-ink-900/10 sm:grid-cols-2 lg:grid-cols-4">
            {safeguards.map((s, i) => (
              <li
                key={s.title}
                className={[
                  "reveal flex flex-col border-b border-ink-900/10 py-8 sm:px-6 lg:border-b-0 lg:py-10",
                  i % 2 === 1 ? "sm:border-l" : "sm:pl-0",
                  i >= 1 ? "lg:border-l lg:pl-6" : "lg:pl-0",
                ].join(" ")}
              >
                <div className="flex items-center justify-between">
                  <Index n={i + 1} />
                  <Icon name={s.icon} className="size-5 text-ink-900" strokeWidth={1.4} />
                </div>
                <h3 className="mt-12 text-lg font-medium tracking-[-0.01em]">{s.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-ink-500">{s.body}</p>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      {/* Testimonials */}
      <Section aria-labelledby="voices-title" className="border-t border-ink-900/10 bg-sand-50">
        <Container>
          <Eyebrow>In their words</Eyebrow>
          <h2 id="voices-title" className="sr-only">
            What investors and founders say
          </h2>
          <div className="mt-10">
            <Testimonials />
          </div>
        </Container>
      </Section>

      {/* FAQ preview */}
      <Section aria-labelledby="faq-title">
        <Container className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-4">
            <SectionHeading id="faq-title" eyebrow="Questions" title="Straight answers," accent="before you commit." />
            <TextLink href="/faq" className="reveal mt-8">
              Read all {faqs.length} answers
            </TextLink>
          </div>
          <div className="reveal min-w-0 lg:col-span-7 lg:col-start-6">
            <FaqAccordion items={faqs.filter((f) => ["Fees", "Safety", "Investing"].includes(f.category)).slice(0, 5)} />
          </div>
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
