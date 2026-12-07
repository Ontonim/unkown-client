import type { Metadata } from "next";
import { getStats } from "@/actions/public/stats";
import { formatNumber } from "@/lib/utils/format";
import { CtaBand } from "@/components/shared/CtaBand";
import { PageHero } from "@/components/shared/PageHero";
import { Icon, Card, Container, IconTile, Section, SectionHeading } from "@/components/ui";

export const metadata: Metadata = {
  title: "Due diligence",
  description: "The five-stage review every company must pass before it can raise on Unisonex — and why most do not.",
};

const monitoring = [
  { icon: "chart" as const, title: "Quarterly reporting", body: "Companies submit management accounts every quarter. We review them before they reach you." },
  { icon: "eye" as const, title: "Covenant tracking", body: "We watch the conditions set at approval and flag any breach to investors." },
  { icon: "alert" as const, title: "Early-warning alerts", body: "Late reports, missed payments or material events trigger an alert on your dashboard." },
];

export default async function DueDiligencePage() {
  // Server action → GET /stats (sample figures until API_BASE_URL is set).
  const { diligenceStages, declineReasons: rejectionReasons } = await getStats();
  const total = diligenceStages[0].count;
  const listed = diligenceStages[diligenceStages.length - 1].count;
  const passRate = total ? Math.round((listed / total) * 100) : 0;

  return (
    <>
      <PageHero
        crumbs={[{ label: "Due diligence", href: "/due-diligence" }]}
        eyebrow="Due diligence"
        title="Most companies that apply"
        accent="never reach you."
        intro="Every application passes five independent checks before an investor sees it. We publish the funnel because rejecting companies is the most valuable work we do."
        aside={
          <Card className="flex items-center gap-6 p-6 sm:p-8">
            <div className="relative size-28 shrink-0">
              <svg viewBox="0 0 36 36" className="size-28 -rotate-90" aria-hidden="true">
                <circle cx="18" cy="18" r="15.9155" fill="none" stroke="var(--color-sand-200)" strokeWidth="3" />
                <circle
                  cx="18"
                  cy="18"
                  r="15.9155"
                  fill="none"
                  stroke="var(--color-navy-700)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={`${passRate} 100`}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-2xl font-semibold text-navy-800 tabular">
                {passRate}%
              </span>
            </div>
            <p className="text-sm leading-relaxed text-ink-500">
              <span className="block text-base font-semibold text-ink-900">
                {formatNumber(listed)} of {formatNumber(total)} approved
              </span>
              Applications in the last 24 months that passed every stage and were listed.
            </p>
          </Card>
        }
      />

      <Section aria-labelledby="stages-title">
        <Container>
          <SectionHeading id="stages-title" eyebrow="The five stages" title="What we check," accent="stage by stage." />
          <ol className="mt-12 space-y-5">
            {diligenceStages.map((stage, i) => {
              const pct = Math.max((stage.count / total) * 100, 5);
              const last = i === diligenceStages.length - 1;
              return (
                <li key={stage.title} className="reveal">
                  <Card className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
                    <div>
                      <div className="flex items-center gap-4">
                        <span className="label-mono w-6 shrink-0 self-start pt-1.5 text-ink-400 tabular">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <div>
                          <h3 className="text-xl font-medium tracking-[-0.015em]">{stage.title}</h3>
                          <p className="label-mono mt-1 text-ink-400">
                            Typically {stage.duration}
                          </p>
                        </div>
                      </div>
                      <p className="mt-4 text-sm leading-relaxed text-ink-500">{stage.summary}</p>
                      <div className="mt-6">
                        <div className="flex items-baseline justify-between text-sm">
                          <span className="text-ink-500">{last ? "Approved and listed" : "Passed this stage"}</span>
                          <span className="font-semibold text-ink-900 tabular">{formatNumber(stage.count)}</span>
                        </div>
                        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-sand-100">
                          <div
                            className={last ? "h-full rounded-full bg-green-500" : "h-full rounded-full bg-navy-600"}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    <ul className="grid gap-3 self-center rounded-2xl bg-sand-50 p-5 text-sm text-ink-700 ring-1 ring-sand-200 sm:grid-cols-2">
                      {stage.checks.map((c) => (
                        <li key={c} className="flex gap-2.5">
                          <Icon name="check" className="mt-0.5 size-4 shrink-0 text-success-500" strokeWidth={2.4} />
                          {c}
                        </li>
                      ))}
                    </ul>
                  </Card>
                </li>
              );
            })}
          </ol>
        </Container>
      </Section>

      <Section aria-labelledby="reject-title" className="border-y border-sand-200 bg-sand-50">
        <Container className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-20">
          <SectionHeading
            id="reject-title"
            eyebrow="Why we say no"
            title="The most common reasons"
            accent="we decline."
            body="Declined companies are told which stage they did not pass and why. Many fix the issue and reapply."
          />
          <Card className="reveal p-6 sm:p-8">
            <ul className="space-y-5">
              {rejectionReasons.map((r) => (
                <li key={r.reason}>
                  <div className="flex items-baseline justify-between gap-4 text-sm">
                    <span className="text-ink-700">{r.reason}</span>
                    <span className="font-semibold text-ink-900 tabular">{r.share}%</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-sand-100">
                    <div className="h-full rounded-full bg-danger-700/70" style={{ width: `${r.share * 2.5}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </Container>
      </Section>

      <Section aria-labelledby="monitor-title">
        <Container>
          <SectionHeading
            id="monitor-title"
            eyebrow="After listing"
            title="Diligence does not stop"
            accent="when the round closes."
            align="center"
          />
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {monitoring.map((m) => (
              <Card key={m.title} className="reveal p-7">
                <IconTile name={m.icon} />
                <h3 className="mt-6 text-lg font-semibold">{m.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-500">{m.body}</p>
              </Card>
            ))}
          </div>
        </Container>
      </Section>

      <CtaBand />
    </>
  );
}
