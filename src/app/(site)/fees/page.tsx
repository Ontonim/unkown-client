import type { Metadata } from "next";
import { faqs } from "@/data/faqs";
import { platformFeePercent } from "@/data/site";
import { calculatePayout } from "@/lib/fees/payout";
import { formatMoney } from "@/lib/utils/format";
import { FaqAccordion } from "@/components/shared/FaqList";
import { FeeCalculator } from "@/components/fees/FeeCalculator";
import { CtaBand } from "@/components/shared/CtaBand";
import { PageHero } from "@/components/shared/PageHero";
import { Icon, Card, Container, Section, SectionHeading } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: "Fees",
  description: `One fee: ${platformFeePercent}% of the profit you realise. Nothing to join, invest or withdraw, and nothing on a loss.`,
};

const schedule = [
  { item: "Opening an account and KYC", fee: "Free" },
  { item: "Browsing listings and data rooms", fee: "Free" },
  { item: "Investing in a listing", fee: "No commission" },
  { item: "Holding an investment", fee: "No management fee" },
  { item: "Withdrawing to your crypto wallet", fee: "Free" },
  { item: "When you realise a profit", fee: `${platformFeePercent}% of the profit`, highlight: true },
  { item: "When an investment makes a loss", fee: "Nothing" },
];

const scenarios = [
  { name: "Strong result", amount: 10_000, rate: 18, years: 3 },
  { name: "Modest result", amount: 10_000, rate: 6, years: 3 },
  { name: "Loss", amount: 10_000, rate: -12, years: 3 },
];

const steps = [
  { title: "Company pays into escrow", body: "Returns and exit proceeds always arrive in the escrow account first." },
  { title: "Profit is calculated", body: "Your payout minus the amount you originally invested. Losses carry forward." },
  { title: "Fee deducted, rest paid", body: `Escrow keeps ${platformFeePercent}% of the profit and sends you everything else.` },
  { title: "Statement issued", body: "A line-by-line payout statement lands in your dashboard and inbox." },
];

export default function FeesPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: "Fees", href: "/fees" }]}
        eyebrow="Fees"
        title="We earn when you earn."
        accent="Not before."
        intro={`No sign-up fees, no commission on investing, no management charges. When an investment pays you a profit, we keep ${platformFeePercent}% of that profit. If it loses money, we earn nothing.`}
        aside={
          <div className="rounded-3xl bg-lime-400 p-8 text-pine-950">
            <p className="label-mono">Our only fee</p>
            <p className="display mt-4 text-8xl tabular">{platformFeePercent}%</p>
            <p className="mt-2 text-base font-medium">of realised profit</p>
            <p className="mt-6 border-t border-pine-950/15 pt-5 text-sm">
              On {formatMoney(1_000)} of profit you keep {formatMoney(1_000 - platformFeePercent * 10)}.
            </p>
          </div>
        }
      />

      <Section aria-labelledby="calc-title">
        <Container>
          <SectionHeading id="calc-title" eyebrow="Calculator" title="See exactly" accent="what you would keep." />
          <div className="reveal mt-10">
            <FeeCalculator />
          </div>
        </Container>
      </Section>

      <Section aria-labelledby="schedule-title" className="border-y border-sand-200 bg-sand-50">
        <Container className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <SectionHeading id="schedule-title" eyebrow="Fee schedule" title="Everything an investor" accent="could pay." />
            <Card className="reveal mt-10 overflow-hidden">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Investor fee schedule</caption>
                <thead className="bg-sand-50 text-xs text-ink-500 uppercase">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold tracking-wide">Activity</th>
                    <th scope="col" className="px-5 py-3 text-right font-semibold tracking-wide">Fee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-200">
                  {schedule.map((row) => (
                    <tr key={row.item} className={row.highlight ? "bg-lime-100/60" : undefined}>
                      <th scope="row" className="px-5 py-4 font-normal text-ink-700">{row.item}</th>
                      <td className={cn("px-5 py-4 text-right font-semibold", row.highlight ? "text-lime-700" : "text-ink-900")}>
                        {row.fee}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          </div>

          <div>
            <SectionHeading id="examples-title" eyebrow="Worked examples" title="Three outcomes," accent="one rule." />
            <div className="mt-10 space-y-4">
              {scenarios.map((s) => {
                const r = calculatePayout(s.amount, s.rate, s.years);
                const loss = r.gain < 0;
                return (
                  <Card key={s.name} className="reveal p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-ink-900">{s.name}</p>
                      <p className="text-xs text-ink-500">
                        {formatMoney(s.amount)} · {s.rate > 0 ? "+" : ""}
                        {s.rate}% a year · {s.years} years
                      </p>
                    </div>
                    <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
                      <div>
                        <dt className="text-xs text-ink-500">{loss ? "Loss" : "Profit"}</dt>
                        <dd className={cn("mt-0.5 font-semibold tabular", loss ? "text-danger-700" : "text-success-700")}>
                          {loss ? "−" : "+"}
                          {formatMoney(Math.abs(r.gain))}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-ink-500">Our fee</dt>
                        <dd className="mt-0.5 font-semibold text-lime-700 tabular">{formatMoney(r.fee)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-ink-500">You receive</dt>
                        <dd className="mt-0.5 font-semibold text-ink-900 tabular">{formatMoney(r.payout)}</dd>
                      </div>
                    </dl>
                  </Card>
                );
              })}
              <p className="text-xs text-ink-500">Hypothetical figures for illustration only.</p>
            </div>
          </div>
        </Container>
      </Section>

      <Section aria-labelledby="how-fee-title">
        <Container>
          <SectionHeading id="how-fee-title" eyebrow="At payout" title="How the fee" accent="is taken." align="center" />
          <ol className="mt-12 grid gap-4 md:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} className="reveal relative rounded-2xl border border-sand-200 bg-surface p-6 shadow-card">
                <span className="flex size-9 items-center justify-center rounded-full bg-pine-50 text-sm font-semibold text-pine-700">
                  {i + 1}
                </span>
                <h3 className="mt-5 font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{s.body}</p>
                {i < steps.length - 1 && (
                  <Icon
                    name="chevronRight"
                    className="absolute top-1/2 -right-3.5 z-10 hidden size-5 -translate-y-1/2 rounded-full bg-canvas text-lime-500 md:block"
                  />
                )}
              </li>
            ))}
          </ol>

          <div className="mx-auto mt-16 max-w-3xl">
            <h2 className="text-center text-2xl font-semibold">Fee questions</h2>
            <div className="mt-6">
              <FaqAccordion items={faqs.filter((f) => f.category === "Fees")} />
            </div>
          </div>
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
