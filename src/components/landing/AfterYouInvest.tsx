import type { CSSProperties } from "react";
import { formatMoney } from "@/lib/utils/format";
import { Monogram, Container, Index, Section, SectionHeading, TextLink } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

const steps = [
  ["Quarterly reports", "Revenue, cash and milestones, written by the company and checked by our analysts."],
  ["One document vault", "Notes, share certificates and annual tax statements, ready to download."],
  ["Payouts to your crypto wallet", "Repayments and exit proceeds, with our fee shown line by line."],
] as const;

/* SAMPLE portfolio for the preview — replace with real screenshots or remove before launch. */
type Status = "Paying" | "On track" | "Report due";

const holdings: { initials: string; name: string; amount: number; status: Status }[] = [
  { initials: "NA", name: "Northwind Agritech", amount: 5_000, status: "Paying" },
  { initials: "HD", name: "Helix Diagnostics", amount: 3_000, status: "On track" },
  { initials: "TL", name: "Tidewater Logistics", amount: 2_500, status: "Paying" },
  { initials: "LS", name: "Lumen Solar Systems", amount: 2_000, status: "Report due" },
];

const statusTone: Record<Status, string> = {
  Paying: "text-success-700",
  "On track": "text-ink-500",
  "Report due": "text-caution-700",
};

const statusDot: Record<Status, string> = {
  Paying: "bg-success-500",
  "On track": "bg-ink-400",
  "Report due": "bg-caution-700",
};

const updates = [
  ["Northwind Agritech", "Q3 report published", "2 days ago"],
  ["Tidewater Logistics", "Repayment of $118 sent to your wallet", "9 days ago"],
  ["Helix Diagnostics", "Second diagnostic centre opened", "3 weeks ago"],
] as const;

export function AfterYouInvest() {
  const invested = holdings.reduce((sum, h) => sum + h.amount, 0);

  return (
    <Section aria-labelledby="after-title">
      <Container className="grid grid-cols-1 gap-16 lg:grid-cols-12 lg:gap-12">
        <div className="min-w-0 lg:col-span-5">
          <SectionHeading
            id="after-title"
            eyebrow="After you invest"
            title="Your money stays in view,"
            accent="until it comes back."
          />
          <ol className="reveal mt-12 border-t border-ink-900/10">
            {steps.map(([title, body], i) => (
              <li key={title} className="grid grid-cols-[2.5rem_1fr] gap-x-4 border-b border-ink-900/10 py-6">
                <Index n={i + 1} className="pt-1" />
                <div>
                  <p className="font-medium text-ink-900">{title}</p>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink-500">{body}</p>
                </div>
              </li>
            ))}
          </ol>
          <TextLink href="/how-it-works" className="reveal mt-10">
            What happens after a round closes
          </TextLink>
        </div>

        <div className="reveal min-w-0 self-center lg:col-span-7">
          <PortfolioPreview invested={invested} />
        </div>
      </Container>
    </Section>
  );
}

/** Decorative preview of the investor portfolio. The facts it shows are sample data. */
function PortfolioPreview({ invested }: { invested: number }) {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-2xl border border-ink-900/10 bg-surface shadow-lift">
      <div className="flex items-center justify-between gap-4 border-b border-ink-900/10 px-5 py-3">
        <div className="flex items-center gap-3">
          <Monogram className="size-5 shrink-0" />
          <p className="label-mono text-ink-900">Portfolio</p>
        </div>
        <p className="label-mono text-ink-400">Sample account</p>
      </div>

      <dl className="grid grid-cols-3 border-b border-ink-900/10">
        {[
          ["Invested", formatMoney(invested)],
          ["Companies", String(holdings.length)],
          ["Paid out", formatMoney(1_840)],
        ].map(([label, value], i) => (
          <div key={label} className={cn("min-w-0 px-5 py-4", i > 0 && "border-l border-ink-900/10")}>
            <dt className="label-mono truncate text-ink-400">{label}</dt>
            <dd className="mt-1.5 text-xl tracking-[-0.02em] text-ink-900 tabular sm:text-2xl">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 md:grid-cols-[1.25fr_1fr]">
        <ul className="divide-y divide-ink-900/10 px-5 py-2">
          {holdings.map((h, i) => (
            <li key={h.name} className="flex items-center gap-3 py-3">
              <span className="label-mono flex size-8 shrink-0 items-center justify-center rounded-md bg-pine-900 text-[11px] text-white">
                {h.initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-ink-900">{h.name}</span>
                <span className={cn("label-mono mt-0.5 flex items-center gap-1.5", statusTone[h.status])}>
                  <span className={cn("size-1.5 rounded-full", statusDot[h.status])} />
                  {h.status}
                </span>
              </span>
              <span className="text-right">
                <span className="block text-[13px] text-ink-900 tabular">{formatMoney(h.amount)}</span>
                <span className="mt-1.5 block h-1 w-16 overflow-hidden rounded-full bg-sand-100">
                  <span
                    className="grow-x block h-full rounded-full bg-pine-800"
                    style={{ width: `${(h.amount / invested) * 100 * 2}%`, "--i": i } as CSSProperties}
                  />
                </span>
              </span>
            </li>
          ))}
        </ul>

        <div className="border-t border-ink-900/10 bg-sand-50/60 px-5 py-4 md:border-t-0 md:border-l">
          <p className="text-[13px] font-medium text-ink-900">Latest updates</p>
          <ul className="mt-3 space-y-4">
            {updates.map(([company, text, when]) => (
              <li key={text} className="border-l-2 border-pine-200 pl-3">
                <p className="label-mono text-ink-400">{company}</p>
                <p className="mt-1 text-[13px] leading-snug text-ink-700">{text}</p>
                <p className="mt-1 text-[11px] text-ink-400">{when}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
