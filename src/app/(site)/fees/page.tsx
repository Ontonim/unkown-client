import type { Metadata } from "next";
import { faqs } from "@/data/faqs";
import { payoutFeePercent, withdrawalFeePercent } from "@/data/site";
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
  description: `Two fees, both only on profit: ${payoutFeePercent}% of the profit at payout and ${withdrawalFeePercent}% of the profit part when you withdraw. Nothing to join, deposit or invest, and nothing on a loss.`,
};

const schedule = [
  { item: "Opening an account and KYC", fee: "Free" },
  { item: "Browsing listings and data rooms", fee: "Free" },
  { item: "Depositing USDT or USDC", fee: "Free" },
  { item: "Investing in a listing", fee: "No commission" },
  { item: "Holding an investment", fee: "No management fee" },
  { item: "When an investment pays out a profit", fee: `${payoutFeePercent}% of the profit`, highlight: true },
  { item: "When an investment makes a loss", fee: "Nothing" },
  { item: "Withdrawing the money you put in", fee: "Free" },
  { item: "Withdrawing profit", fee: `${withdrawalFeePercent}% of the profit part`, highlight: true },
  { item: "Sending coins on the blockchain", fee: "Network fee, shown before you confirm" },
];

const scenarios = [
  { name: "Strong result", amount: 10_000, rate: 18, years: 3 },
  { name: "Modest result", amount: 10_000, rate: 6, years: 3 },
  { name: "Loss", amount: 10_000, rate: -12, years: 3 },
];

const steps = [
  { title: "Profit is worked out", body: "When an investment ends, we work out what it made over the amount you put in." },
  { title: "Transaction fee taken", body: `We keep ${payoutFeePercent}% of the profit. Everything else goes into your wallet. A loss pays no fee.` },
  { title: "You withdraw", body: `Withdrawals take profit first. We keep ${withdrawalFeePercent}% of that profit part; the money you put in comes out free.` },
  { title: "Network fee, then sent", body: "You pay the blockchain's fee to send the coins. The review shows every fee before you confirm." },
];

/** $1,000 of profit on $1,000 invested (a 100% return over one year). */
const heroExample = calculatePayout(1_000, 100, 1);

export default function FeesPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: "Fees", href: "/fees" }]}
        eyebrow="Fees"
        title="We earn when you earn."
        accent="Not before."
        intro={`No sign-up fees, no commission on investing, no management charges. When an investment pays you a profit, we keep ${payoutFeePercent}% of that profit, and ${withdrawalFeePercent}% of the profit part when you withdraw it. If it loses money, we earn nothing.`}
        aside={
          <div className="rounded-3xl bg-green-400 p-8 text-navy-950">
            <p className="label-mono">Our fees, only on profit</p>
            <p className="display mt-4 text-8xl tabular">{payoutFeePercent}%</p>
            <p className="mt-2 text-base font-medium">of the profit, at payout</p>
            <p className="mt-4 text-base font-medium">
              <span className="tabular">{withdrawalFeePercent}%</span> of the profit part, when you withdraw
            </p>
            <p className="mt-6 border-t border-navy-950/15 pt-5 text-sm">
              On {formatMoney(1_000)} of profit, {formatMoney(heroExample.payout - 1_000)} reaches your wallet and{" "}
              {formatMoney(heroExample.withdrawn - 1_000)} reaches you if you withdraw it all, before the network fee.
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
                    <tr key={row.item} className={row.highlight ? "bg-green-100/60" : undefined}>
                      <th scope="row" className="px-5 py-4 font-normal text-ink-700">{row.item}</th>
                      <td className={cn("px-5 py-4 text-right font-semibold", row.highlight ? "text-green-700" : "text-ink-900")}>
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
                        <dt className="text-xs text-ink-500">Fee at payout</dt>
                        <dd className="mt-0.5 font-semibold text-green-700 tabular">{formatMoney(r.fee)}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-ink-500">In your wallet</dt>
                        <dd className="mt-0.5 font-semibold text-ink-900 tabular">{formatMoney(r.payout)}</dd>
                      </div>
                    </dl>
                    <p className="mt-3 border-t border-sand-200 pt-3 text-xs text-ink-500">
                      {r.withdrawalFee > 0 ? (
                        <>
                          Withdraw it all: <span className="tabular">{formatMoney(r.withdrawalFee)}</span> fee on the profit
                          part, so <span className="font-semibold text-ink-900 tabular">{formatMoney(r.withdrawn)}</span>{" "}
                          reaches you before the network fee.
                        </>
                      ) : (
                        <>Withdraw it all: no fee, because there is no profit. Only the network fee applies.</>
                      )}
                    </p>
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
          <SectionHeading id="how-fee-title" eyebrow="Payout and withdrawal" title="How the fees" accent="are taken." align="center" />
          <ol className="mt-12 grid gap-4 md:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} className="reveal relative rounded-2xl border border-sand-200 bg-surface p-6 shadow-card">
                <span className="flex size-9 items-center justify-center rounded-full bg-navy-50 text-sm font-semibold text-navy-700">
                  {i + 1}
                </span>
                <h3 className="mt-5 font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{s.body}</p>
                {i < steps.length - 1 && (
                  <Icon
                    name="chevronRight"
                    className="absolute top-1/2 -right-3.5 z-10 hidden size-5 -translate-y-1/2 rounded-full bg-canvas text-green-500 md:block"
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
