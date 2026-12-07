import type { Metadata } from "next";
import { getOpportunities } from "@/actions/public/opportunities";
import { formatCompactMoney } from "@/lib/utils/format";
import { OpportunitiesExplorer } from "@/components/opportunities/OpportunitiesExplorer";
import { CtaBand } from "@/components/shared/CtaBand";
import { PageHero } from "@/components/shared/PageHero";
import { RiskNote } from "@/components/shared/RiskNote";
import { Container, Section } from "@/components/ui";

export const metadata: Metadata = {
  title: "Opportunities",
  description: "Verified private companies currently raising on Unisonex, each with a full data room and risk rating.",
};

export default async function OpportunitiesPage() {
  // Server action → GET /opportunities (sample listings until API_BASE_URL is set).
  const { deals, summary: totals } = await getOpportunities();
  const { target, raised, investors } = totals;

  const summary = [
    { label: "Open listings", value: String(totals.openCount) },
    { label: "Seeking", value: formatCompactMoney(target) },
    { label: "Committed so far", value: formatCompactMoney(raised) },
    { label: "Investors in open rounds", value: investors.toLocaleString("en-US") },
  ];

  return (
    <>
      <PageHero
        crumbs={[{ label: "Opportunities", href: "/opportunities" }]}
        eyebrow="Open opportunities"
        title="Currently raising,"
        accent="fully documented."
        intro="Every company here passed our five-stage review. Open any listing to see the summary; verified investors get the full data room."
        aside={
          <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-white/15">
            {summary.map((s, i) => (
              <div
                key={s.label}
                className={`p-5 ${i % 2 === 1 ? "border-l border-white/15" : ""} ${i >= 2 ? "border-t border-white/15" : ""}`}
              >
                <dt className="label-mono text-navy-300">{s.label}</dt>
                <dd className="display mt-2 text-4xl text-white tabular">{s.value}</dd>
              </div>
            ))}
          </dl>
        }
      />

      <Section aria-label="Listings" className="pt-10 sm:pt-14 lg:pt-16">
        <Container>
          <OpportunitiesExplorer deals={deals} />
          <RiskNote className="mt-10">
            Projected returns are estimates based on each company&apos;s plan and our analysis. They are not guaranteed,
            and you could lose some or all of the money you invest.
          </RiskNote>
        </Container>
      </Section>

      <CtaBand title="Ready to see the full data rooms?" body="Verification takes about ten minutes and unlocks every document." />
    </>
  );
}
