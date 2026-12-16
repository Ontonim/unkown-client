import type { Metadata } from "next";
import { investorSteps, payoutFeePercent } from "@/data/site";
import { JourneyTabs, type Journey } from "@/components/how-it-works/JourneyTabs";
import { CtaBand } from "@/components/shared/CtaBand";
import { PageHero } from "@/components/shared/PageHero";
import { RiskNote } from "@/components/shared/RiskNote";
import type { IconName } from "@/components/ui";
import { ButtonLink, Container, IconTile, Section, SectionHeading } from "@/components/ui";

export const metadata: Metadata = {
  title: "How it works",
  description: "How Unisonex invests your money in vetted businesses abroad and pays you the profit, step by step.",
};

const journeys: Journey[] = [
  {
    key: "investors",
    label: "For investors",
    icon: "chart",
    steps: investorSteps,
  },
];

const dataRoom: { icon: IconName; title: string; body: string }[] = [
  { icon: "document", title: "Diligence report", body: "Our analysts' findings, the risks we found and how the company answered." },
  { icon: "chart", title: "Financials", body: "Two years of accounts, management accounts and bank statements." },
  { icon: "scale", title: "Legal pack", body: "Incorporation documents, cap table, material contracts and the investment agreement." },
  { icon: "layers", title: "Use of funds", body: "Exactly where the money goes, with milestones the company has committed to." },
  { icon: "users", title: "Management", body: "Founder and director backgrounds, plus our reference calls." },
  { icon: "alert", title: "Risk rating", body: "Moderate, Elevated or High — with the reasons spelled out." },
];

const lifecycle = [
  { label: "Round opens", body: "Listing goes live to verified investors." },
  { label: "Funds in escrow", body: "Commitments held in segregated custody by [Custodian]." },
  { label: "Round closes", body: "Target met; we invest the total in the business." },
  { label: "Holding period", body: "The business reports and pays us as agreed." },
  { label: "Payout", body: `We pay you, minus ${payoutFeePercent}% of the profit.` },
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: "How it works", href: "/how-it-works" }]}
        eyebrow="How it works"
        title="We invest abroad for you,"
        accent="and pay you the profit."
        intro="Unisonex is your broker. You choose from vetted businesses in other countries; we invest your money, collect what they pay and send it to you after our fee. We are paid only when you make a profit."
      />

      <Section aria-label="Your steps as an investor">
        <Container>
          <JourneyTabs journeys={journeys} />
        </Container>
      </Section>

      <Section aria-labelledby="dataroom-title" className="border-y border-sand-200 bg-sand-50">
        <Container>
          <SectionHeading
            id="dataroom-title"
            eyebrow="Before you invest"
            title="What you see in every"
            accent="data room."
            body="Verified investors get the same information our investment committee used to approve the listing."
          />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {dataRoom.map((d) => (
              <div key={d.title} className="reveal rounded-2xl border border-sand-200 bg-surface p-6 shadow-card">
                <IconTile name={d.icon} />
                <h3 className="mt-5 text-lg font-semibold">{d.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{d.body}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <Section aria-labelledby="lifecycle-title">
        <Container>
          <SectionHeading
            id="lifecycle-title"
            eyebrow="Life of an investment"
            title="From commitment"
            accent="to payout."
            align="center"
          />
          <ol className="mt-14 grid grid-cols-1 md:grid-cols-5">
            {lifecycle.map((s, i) => (
              <li
                key={s.label}
                className="reveal grid grid-cols-[2.5rem_1fr] gap-x-4 border-t border-ink-900/10 py-6 md:block md:border-t-2 md:pt-6 md:pr-6"
                style={{ borderTopColor: i === lifecycle.length - 1 ? "var(--color-green-500)" : undefined }}
              >
                <span className="label-mono text-ink-400 tabular">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <p className="font-medium text-ink-900 md:mt-8">{s.label}</p>
                  <p className="mt-1 text-sm text-ink-500">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mx-auto mt-14 flex max-w-3xl flex-col items-center gap-6">
            <RiskNote className="w-full" />
            <div className="flex flex-col gap-3 sm:flex-row">
              <ButtonLink href="/opportunities" arrow>
                Browse opportunities
              </ButtonLink>
              <ButtonLink href="/fees" variant="secondary">
                See how fees work
              </ButtonLink>
            </div>
          </div>
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
