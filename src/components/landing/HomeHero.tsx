import type { CSSProperties } from "react";
import Link from "next/link";
import { fundedPercent } from "@/lib/opportunities/funding";
import type { Deal } from "@/types/opportunity";
import { payoutFeePercent, type diligenceStages as sampleStages } from "@/data/site";
import { formatMoney, formatNumber } from "@/lib/utils/format";
import { calculatePayout } from "@/lib/fees/payout";
import { Icon, Monogram, ButtonLink, Container, Eyebrow, RiseWords, wordCount } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { LiveMarket } from "@/components/landing/LiveMarket";

const lead = "Invest in businesses abroad, with the";
const tail = "on the table.";

type Stage = (typeof sampleStages)[number];

export function HomeHero({ deal, stages }: { deal?: Deal; stages: Stage[] }) {
  return (
    <section aria-labelledby="hero-title" className="relative bg-white">
      <Container className="grid grid-cols-1 gap-12 pt-12 pb-16 sm:pt-16 lg:grid-cols-12 lg:items-center lg:gap-12 lg:pt-20 lg:pb-24">
        <div className="min-w-0 lg:col-span-6">
          <Eyebrow className="animate-fade-in">Regulated cross-border investing</Eyebrow>

          <h1
            id="hero-title"
            aria-label={`${lead} evidence ${tail}`}
            className="display mt-7 text-[2.9rem] text-ink-900 sm:text-6xl xl:text-[5rem]"
          >
            <span aria-hidden="true">
              <RiseWords text={lead} />{" "}
              <span className="text-green-600">
                <RiseWords text="evidence" start={wordCount(lead)} />
              </span>{" "}
              <RiseWords text={tail} start={wordCount(lead) + 1} />
            </span>
          </h1>

          <div className="animate-fade-in [animation-delay:450ms]">
            <p className="mt-7 max-w-lg text-base leading-relaxed text-pretty text-ink-500 sm:text-lg">
              We invest your money in vetted businesses in other countries. When they pay profit, we keep{" "}
              {payoutFeePercent}% of it and send the rest to you. No profit, no fee.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/opportunities" size="lg" arrow>
                Explore opportunities
              </ButtonLink>
              <ButtonLink href="/#how" variant="secondary" size="lg">
                How it works
              </ButtonLink>
            </div>
            {/* Short risk and cost line beside the CTA, full warning in the footer. */}
            <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-500">
              <span>Free to open</span>
              <span aria-hidden="true" className="size-1 rounded-full bg-ink-400/60" />
              <Link href="/legal/risk-warning" className="inline-flex min-h-6 items-center underline-offset-4 hover:text-ink-900 hover:underline">
                Capital at risk
              </Link>
              <span aria-hidden="true" className="size-1 rounded-full bg-ink-400/60" />
              <Link href="/fees" className="inline-flex min-h-6 items-center underline-offset-4 hover:text-ink-900 hover:underline">
                How we make money
              </Link>
            </p>
          </div>
        </div>

        <div className="min-w-0 animate-fade-in [animation-delay:300ms] lg:col-span-6">
          <LiveMarket />
        </div>
      </Container>

      {/* The product itself: the deal room an investor sees. A mock-up, so phones skip it
          (the real open rounds follow right after) and the page stays a sensible length. */}
      <Container className="hidden pb-4 md:block">
        {deal && <DealRoomPreview deal={deal} stages={stages} />}
      </Container>
    </section>
  );
}

/* --------------------------------------------------------------------------
 * A faithful preview of the product: the deal room an investor sees.
 * Decorative (aria-hidden) — the same facts are available on the listing page.
 * ----------------------------------------------------------------------- */

// SAMPLE quarterly revenue, $K — replace with the listing's audited figures.
const revenue = [310, 342, 365, 401, 446, 470, 528, 571];
const quarters = ["Q1", "Q2", "Q3", "Q4", "Q1", "Q2", "Q3", "Q4"];

const sections = ["Overview", "Financials", "Documents", "Diligence report", "Investor Q&A", "Updates"];

function DealRoomPreview({ deal, stages }: { deal: Deal; stages: Stage[] }) {
  const pct = fundedPercent(deal);
  const amount = 5_000;
  const { gain, fee, payout } = calculatePayout(amount, 16, 3);
  const max = Math.max(...revenue);

  return (
    <div aria-hidden="true" className="relative animate-fade-in [animation-delay:550ms]">
      <div className="overflow-hidden rounded-2xl border border-ink-900/10 bg-surface shadow-lift">
        {/* App bar */}
        <div className="flex items-center justify-between gap-4 border-b border-ink-900/10 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <Monogram className="size-5 shrink-0" />
            <p className="label-mono truncate text-ink-400">
              Opportunities <span className="text-ink-400">/</span> <span className="text-ink-900">{deal.name}</span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="label-mono hidden items-center gap-1.5 rounded-full bg-success-50 px-2.5 py-1 text-success-700 sm:inline-flex">
              <span className="size-1.5 rounded-full bg-success-500" />
              Verified listing
            </span>
            <span className="inline-flex h-8 items-center rounded-full bg-green-400 px-3.5 text-xs font-semibold text-navy-950">
              Invest
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[13rem_1fr_19rem]">
          {/* Section nav */}
          <nav className="hidden border-r border-ink-900/10 p-3 lg:block">
            <ul className="space-y-0.5 text-[13px]">
              {sections.map((s, i) => (
                <li
                  key={s}
                  className={cn(
                    "flex items-center justify-between rounded-md px-3 py-2",
                    i === 0 ? "bg-sand-50 font-medium text-ink-900" : "text-ink-500",
                  )}
                >
                  {s}
                  {s === "Documents" && <span className="label-mono text-ink-400">24</span>}
                </li>
              ))}
            </ul>
          </nav>

          {/* Main */}
          <div className="min-w-0 p-5 sm:p-7">
            <div className="flex items-center gap-3.5">
              <span className="label-mono flex size-11 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-[13px] text-white">
                {deal.initials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-lg font-medium tracking-[-0.01em] text-ink-900">{deal.name}</p>
                <p className="text-[13px] text-ink-500">
                  {deal.sector} · {deal.location} · Est. {deal.founded}
                </p>
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-2 border-y border-ink-900/10 sm:grid-cols-4">
              {[
                ["Target raise", formatMoney(deal.targetRaise)],
                ["Committed", `${pct}%`],
                ["Investors", formatNumber(deal.investors)],
                ["Projected p.a.", deal.projectedReturn],
              ].map(([label, value], i) => (
                <div
                  key={label}
                  className={cn(
                    "py-4",
                    i % 2 === 1 && "border-l border-ink-900/10 pl-4",
                    i >= 2 && "border-t border-ink-900/10 sm:border-t-0",
                    i === 2 && "sm:border-l sm:pl-4",
                  )}
                >
                  <dt className="label-mono text-ink-400">{label}</dt>
                  <dd className="mt-1.5 text-xl tracking-[-0.02em] text-ink-900 tabular">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-[1.3fr_1fr]">
              {/* Revenue chart */}
              <div className="min-w-0">
                <div className="flex items-baseline justify-between">
                  <p className="text-[13px] font-medium text-ink-900">Quarterly revenue</p>
                  <p className="label-mono text-success-700">+64% YoY</p>
                </div>
                <div className="mt-4 flex h-36 items-end gap-1.5 sm:gap-2">
                  {revenue.map((v, i) => (
                    <div key={i} className="flex h-full flex-1 flex-col justify-end gap-1.5">
                      <div
                        className={cn("grow-y-in rounded-[3px]", i >= 4 ? "bg-navy-800" : "bg-navy-200")}
                        style={{ height: `${(v / max) * 100}%`, "--i": i } as CSSProperties}
                      />
                      <span className="label-mono text-center text-[9px] text-ink-400">{quarters[i]}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 flex gap-4 text-[11px] text-ink-400">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-[2px] bg-navy-200" />
                    FY23
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 rounded-[2px] bg-navy-800" />
                    FY24 · audited
                  </span>
                </p>
              </div>

              {/* Diligence checklist */}
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-ink-900">Diligence</p>
                <ul className="mt-3 divide-y divide-ink-900/10 border-y border-ink-900/10">
                  {stages.map((s) => (
                    <li key={s.title} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                      <span className="truncate text-ink-700">{s.title}</span>
                      <span className="label-mono flex shrink-0 items-center gap-1 text-success-700">
                        <Icon name="check" className="size-3" strokeWidth={2.4} />
                        Passed
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Invest panel */}
          <div className="border-t border-ink-900/10 bg-sand-50/60 p-5 sm:p-7 lg:border-t-0 lg:border-l">
            <p className="label-mono text-ink-400">Your commitment</p>
            <p className="mt-2 text-4xl tracking-[-0.03em] text-ink-900 tabular">{formatMoney(amount)}</p>
            <div className="mt-4 h-1 overflow-hidden rounded-full bg-sand-200">
              <div className="grow-x-in h-full rounded-full bg-navy-900" style={{ width: `${pct}%`, "--d": "1100ms" } as CSSProperties} />
            </div>
            <p className="mt-2 text-[11px] text-ink-500 tabular">
              {formatMoney(deal.raised)} of {formatMoney(deal.targetRaise)} · {deal.daysLeft} days left
            </p>

            <dl className="mt-6 space-y-2.5 border-t border-ink-900/10 pt-5 text-[13px]">
              <PanelRow label="Projected profit (3 yrs)" value={`+${formatMoney(gain)}`} tone="text-success-700" />
              <PanelRow label={`Platform fee · ${payoutFeePercent}% of profit`} value={`−${formatMoney(fee)}`} />
              <PanelRow label="Fee if no profit" value={formatMoney(0)} />
              <div className="border-t border-ink-900/10 pt-2.5">
                <PanelRow label="Projected payout" value={formatMoney(payout)} strong />
              </div>
            </dl>
            <p className="mt-5 flex items-start gap-2 text-[11px] leading-relaxed text-ink-400">
              <Icon name="vault" className="mt-px size-3.5 shrink-0" />
              Funds settle to escrow and release only if the round closes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function PanelRow({ label, value, tone, strong }: { label: string; value: string; tone?: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className={strong ? "font-medium text-ink-900" : "text-ink-500"}>{label}</dt>
      <dd className={cn("tabular", tone ?? "text-ink-900", strong && "text-base font-medium")}>{value}</dd>
    </div>
  );
}
