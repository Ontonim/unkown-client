import Link from "next/link";
import { fundedPercent } from "@/lib/opportunities/funding";
import type { Deal, Risk } from "@/types/opportunity";
import { formatMoney, formatNumber } from "@/lib/utils/format";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

export const riskTone: Record<Risk, string> = {
  Moderate: "bg-success-50 text-success-700 ring-success-700/15",
  Elevated: "bg-caution-50 text-caution-700 ring-caution-700/15",
  High: "bg-danger-50 text-danger-700 ring-danger-700/15",
};

export function RiskBadge({ risk }: { risk: Risk }) {
  return (
    <span className={cn("label-mono inline-flex items-center rounded-full px-2 py-0.5 ring-1", riskTone[risk])}>
      {risk} risk
    </span>
  );
}

export function CompanyMark({ initials, size = "md" }: { initials: string; size?: "md" | "lg" }) {
  return (
    <span
      className={cn(
        "label-mono flex shrink-0 items-center justify-center rounded-lg bg-pine-900 text-white",
        size === "md" ? "size-11 text-[13px]" : "size-16 text-base",
      )}
    >
      {initials}
    </span>
  );
}

export function FundingBar({ deal, label }: { deal: Deal; label?: boolean }) {
  const pct = fundedPercent(deal);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold text-ink-900 tabular">{formatMoney(deal.raised)}</span>
        <span className="text-xs text-ink-500 tabular">
          {pct}% of {formatMoney(deal.targetRaise)}
        </span>
      </div>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-sand-100"
        role="progressbar"
        aria-label={label ? `${deal.name} funding progress` : undefined}
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="grow-x h-full rounded-full bg-pine-900" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function DealCard({ deal, className }: { deal: Deal; className?: string }) {
  const closingSoon = deal.daysLeft <= 7;

  return (
    <article
      className={cn(
        "group relative flex min-w-0 flex-col rounded-2xl border border-ink-900/10 bg-surface p-6 transition-colors duration-300 ease-luxe hover:border-ink-900/35 sm:p-7",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3.5">
          <CompanyMark initials={deal.initials} />
          <div className="min-w-0">
            <h3 className="truncate text-[17px] font-medium tracking-[-0.01em]">
              {/* Stretched link: the whole card is clickable, other content stays selectable. */}
              <Link href={`/opportunities/${deal.slug}`} className="after:absolute after:inset-0 after:rounded-2xl">
                {deal.name}
              </Link>
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-500">
              <Icon name="pin" className="size-3.5" />
              {deal.location} · {deal.sector}
            </p>
          </div>
        </div>
        <span className="label-mono inline-flex shrink-0 items-center gap-1.5 text-success-700">
          <span className="size-1.5 rounded-full bg-success-500" aria-hidden="true" />
          Verified
        </span>
      </div>

      <p className="mt-5 text-sm leading-relaxed text-ink-500">{deal.summary}</p>

      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-ink-900/10 pt-5">
        <Metric label="Projected return" value={`${deal.projectedReturn} p.a.`} highlight />
        <Metric label="Minimum" value={formatMoney(deal.minInvestment)} />
        <Metric label="Term" value={deal.term} />
        <div>
          <dt className="label-mono text-ink-400">Risk rating</dt>
          <dd className="mt-1.5">
            <RiskBadge risk={deal.risk} />
          </dd>
        </div>
      </dl>

      <div className="mt-auto pt-6">
        <FundingBar deal={deal} />
        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium">
            <span className="flex items-center gap-1.5 text-ink-500 tabular">
              <Icon name="users" className="size-3.5" />
              {formatNumber(deal.investors)} investors
            </span>
            <span className={cn("flex items-center gap-1.5", closingSoon ? "text-caution-700" : "text-ink-500")}>
              <Icon name="clock" className="size-3.5" />
              {closingSoon ? `Closing in ${deal.daysLeft} days` : `${deal.daysLeft} days left`}
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-ink-900">
            View details
            <Icon name="arrowRight" className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </article>
  );
}

function Metric({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div>
      <dt className="label-mono text-ink-400">{label}</dt>
      <dd className={cn("mt-1.5 text-[17px] tracking-[-0.01em] tabular", highlight ? "text-success-700" : "text-ink-900")}>
        {value}
      </dd>
    </div>
  );
}
