import { Container, Index, Section, SectionHeading, TextLink } from "@/components/ui";

const risks = [
  ["You could lose all of it", "Many young companies fail or pay back less than planned. Invest only money you can afford to lose."],
  ["Your money is locked in", "There is no stock exchange for these notes or shares. Expect to hold until the term ends or the company exits."],
  ["Currencies and countries move", "These businesses earn in other currencies, under other laws. Exchange rates or transfer limits can cut what reaches you."],
  ["Payouts are not guaranteed", "Projected returns are estimates. Repayments and dividends can be late, smaller or stop."],
  ["Spread it out", "Put only a small part of your savings into private companies, and split it across several."],
] as const;

/** Plain-language risk summary. The full statement lives at /legal/risk-warning. */
export function KeyRisks() {
  return (
    <Section aria-labelledby="risks-title" className="border-b border-ink-900/10">
      <Container className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <SectionHeading
            id="risks-title"
            eyebrow="Before you invest"
            title="Five things to know"
            accent="before you put money in."
          />
          <TextLink href="/legal/risk-warning" className="reveal mt-8">
            Read the full risk warning
          </TextLink>
        </div>

        <ol className="reveal min-w-0 border-t border-ink-900 lg:col-span-7 lg:col-start-6">
          {risks.map(([title, body], i) => (
            <li
              key={title}
              className="grid grid-cols-[2.5rem_1fr] gap-x-4 border-b border-ink-900/10 py-6 sm:grid-cols-[3rem_15rem_1fr]"
            >
              <Index n={i + 1} className="pt-1" />
              <p className="font-medium text-ink-900">{title}</p>
              <p className="col-start-2 mt-1 text-[15px] leading-relaxed text-ink-500 sm:col-start-3 sm:mt-0">{body}</p>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}
