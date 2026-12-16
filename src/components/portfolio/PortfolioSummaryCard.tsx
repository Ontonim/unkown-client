import { changeText } from "@/lib/invest/invest";
import { formatCents } from "@/lib/utils/format";
import { signedCents } from "@/lib/wallet/format";
import type { PortfolioSummary } from "@/types/investment";
import { BrandPanel, glassTile, PanelEyebrow, onDarkTone } from "@/components/app-shell/BrandPanel";
import { CountUpMoney, Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/**
 * The top of Portfolio: what the running investments are worth now, what
 * went in, and the result of everything that has paid out. A loss carries a
 * sign and the word, never colour alone.
 */
export function PortfolioSummaryCard({ summary }: { summary: PortfolioSummary }) {
  const money = (cents: number) => formatCents(cents, summary.currency);
  const change = summary.currentValueCents - summary.investedNowCents;
  const profit = summary.allTimeProfitCents;
  return (
    <BrandPanel className="rounded-3xl">
      <section aria-labelledby="portfolio-value" className="p-6 sm:p-8">
        <h2 id="portfolio-value">
          <PanelEyebrow>Current value</PanelEyebrow>
        </h2>
        <p className="tabular mt-1 text-[44px] leading-tight font-semibold tracking-[-0.035em] text-white sm:text-6xl">
          <CountUpMoney cents={summary.currentValueCents} currency={summary.currency} fractionClassName="text-navy-300" />
        </p>
        {summary.investedNowCents > 0 && (
          <p className="mt-3 inline-flex flex-wrap items-center gap-x-1.5 rounded-full bg-white/[0.08] px-3 py-1 text-sm">
            <span className={cn("tabular font-semibold", onDarkTone(change))}>
              {change === 0 ? "No change" : `${changeText(summary.currentValueCents, summary.investedNowCents, money)} ${change > 0 ? "profit" : "loss"}`}
            </span>
            <span className="text-navy-100">so far, not paid out yet</span>
          </p>
        )}
        <dl className="mt-6 grid grid-cols-2 gap-2">
          <div className={cn("min-w-0 p-3.5", glassTile)}>
            <dt className="text-xs text-navy-200">Invested now</dt>
            <dd className="tabular mt-0.5 text-lg font-semibold text-white">{money(summary.investedNowCents)}</dd>
          </div>
          <div className={cn("min-w-0 p-3.5", glassTile)}>
            <dt className="text-xs text-navy-200">All-time profit, after fees</dt>
            <dd className={cn("tabular mt-0.5 text-lg font-semibold", profit === 0 ? "text-white" : onDarkTone(profit))}>
              {signedCents(profit, summary.currency)}
              {profit < 0 && " loss"}
            </dd>
          </div>
        </dl>
      </section>
    </BrandPanel>
  );
}

export function PortfolioSummarySkeleton() {
  return (
    <div className="rounded-3xl bg-navy-950 p-6 sm:p-8">
      <Skeleton className="h-3 w-24 bg-white/10!" />
      <Skeleton className="mt-3 h-10 w-48 bg-white/10!" />
      <Skeleton className="mt-3 h-6 w-56 rounded-full bg-white/10!" />
      <div className="mt-6 grid grid-cols-2 gap-4 border-t border-white/10 pt-5">
        <Skeleton className="h-11 bg-white/10!" />
        <Skeleton className="h-11 bg-white/10!" />
      </div>
    </div>
  );
}
