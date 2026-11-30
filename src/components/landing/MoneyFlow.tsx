import type { ReactNode } from "react";
import { platformFeePercent } from "@/data/site";
import { formatMoney } from "@/lib/utils/format";
import { Icon, Container, Index, Section, SectionHeading } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

export type FlowStep = { title: string; body: string };

/** Worked example of the fee: the platform keeps a share of the profit, never of the money invested. */
export function feeExample(invested = 1_000, profit = 200) {
  const fee = (profit * platformFeePercent) / 100;
  return { invested, profit, fee, payout: invested + profit - fee };
}

/**
 * How money moves through Vestora, as numbered steps with arrows between them,
 * then a worked example. The fee step is the one highlighted step.
 */
export function MoneyFlow({
  id,
  eyebrow,
  title,
  accent,
  body,
  steps,
  highlight,
  example,
  aside,
  className,
}: {
  id: string;
  eyebrow: string;
  title: string;
  accent: string;
  body?: string;
  steps: FlowStep[];
  /** Zero-based index of the step to mark (the fee). */
  highlight?: number;
  example?: boolean;
  aside?: ReactNode;
  className?: string;
}) {
  const ex = feeExample();

  return (
    <Section id={id} aria-labelledby={`${id}-title`} className={cn("scroll-mt-16", className)}>
      <Container>
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <SectionHeading id={`${id}-title`} eyebrow={eyebrow} title={title} accent={accent} body={body} />
          {aside}
        </div>

        <ol className="reveal mt-14 grid grid-cols-1 border-t border-ink-900 lg:grid-cols-5">
          {steps.map((s, i) => {
            const marked = i === highlight;
            return (
              <li
                key={s.title}
                className={cn(
                  "relative grid grid-cols-[2.5rem_1fr] gap-x-4 border-b border-ink-900/10 py-6 lg:flex lg:flex-col lg:border-b-0 lg:px-5 lg:py-8",
                  i > 0 && "lg:border-l",
                  i === 0 && "lg:pl-0",
                  marked && "bg-lime-100 px-4 lg:px-5",
                )}
              >
                <Index n={i + 1} className="pt-1 lg:pt-0" />
                <div className="lg:mt-10">
                  <p className="font-medium text-ink-900">{s.title}</p>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-ink-500">{s.body}</p>
                </div>
                {i < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-8 -right-3 z-10 hidden size-6 items-center justify-center rounded-full border border-ink-900/15 bg-white text-ink-900 lg:flex"
                  >
                    <Icon name="arrowRight" className="size-3" />
                  </span>
                )}
              </li>
            );
          })}
        </ol>

        {example && (
          <dl className="reveal mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-ink-900/10 bg-ink-900/10 sm:grid-cols-4">
            {[
              ["You invest", formatMoney(ex.invested), "text-ink-900"],
              ["The business pays profit", `+${formatMoney(ex.profit)}`, "text-ink-900"],
              [`Our fee: ${platformFeePercent}% of the profit`, `−${formatMoney(ex.fee)}`, "text-ink-900"],
              ["You receive", formatMoney(ex.payout), "text-pine-700"],
            ].map(([label, value, tone], i) => (
              <div key={label} className={cn("bg-white px-5 py-5", i === 3 && "bg-sand-50")}>
                <dt className="label-mono text-ink-400">{label}</dt>
                <dd className={cn("mt-2 text-3xl tracking-[-0.03em] tabular", tone, i === 3 && "font-medium")}>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {example && (
          <p className="mt-3 text-[13px] text-ink-500">
            Example only. If the business makes no profit, our fee is $0. You can still lose some or all of the money
            you invest.
          </p>
        )}
      </Container>
    </Section>
  );
}
