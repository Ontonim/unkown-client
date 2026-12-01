import { changeText } from "@/lib/invest/invest";
import { formatCents } from "@/lib/utils/format";
import { signedCents } from "@/lib/wallet/format";
import type { PortfolioSummary } from "@/types/investment";
import { Skeleton } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

const tone = (cents: number) => (cents > 0 ? "text-success-700" : cents < 0 ? "text-danger-700" : "text-ink-500");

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
    <section aria-labelledby="portfolio-value" className="rounded-2xl border border-sand-200 p-5">
      <h2 id="portfolio-value" className="text-sm font-normal text-ink-500">
        Current value
      </h2>
      <p className="tabular mt-1 text-3xl font-semibold tracking-[-0.02em] text-ink-900">{money(summary.currentValueCents)}</p>
      {summary.investedNowCents > 0 && (
        <p className="mt-1 text-sm">
          <span className={cn("tabular font-medium", tone(change))}>
            {change === 0 ? "No change" : `${changeText(summary.currentValueCents, summary.investedNowCents, money)} ${change > 0 ? "profit" : "loss"}`}
          </span>{" "}
          <span className="text-ink-500">so far, not paid out yet</span>
        </p>
      )}
      <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-sand-200 pt-4">
        <div className="min-w-0">
          <dt className="text-xs text-ink-500">Invested now</dt>
          <dd className="tabular mt-0.5 text-[15px] font-semibold text-ink-900">{money(summary.investedNowCents)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs text-ink-500">All-time profit, after fees</dt>
          <dd className={cn("tabular mt-0.5 text-[15px] font-semibold", profit === 0 ? "text-ink-900" : tone(profit))}>
            {signedCents(profit, summary.currency)}
            {profit < 0 && " loss"}
          </dd>
        </div>
      </dl>
    </section>
  );
}

export function PortfolioSummarySkeleton() {
  return (
    <div className="rounded-2xl border border-sand-200 p-5">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="mt-2 h-9 w-40" />
      <Skeleton className="mt-2 h-4 w-48" />
      <div className="mt-4 grid grid-cols-2 gap-4 border-t border-sand-200 pt-4">
        <Skeleton className="h-10" />
        <Skeleton className="h-10" />
      </div>
    </div>
  );
}
