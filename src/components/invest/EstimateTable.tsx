import { changeText } from "@/lib/invest/invest";
import { formatCents } from "@/lib/utils/format";
import { formatWhen } from "@/lib/wallet/format";
import type { InvestEstimate } from "@/types/investment";
import { cn } from "@/lib/utils/cn";

/**
 * What could come back: good, expected and poor case, after fees, and when.
 * A loss is shown as plainly as a gain, with a sign and a word, never by colour alone.
 */
export function EstimateTable({ estimate, showWhen = true }: { estimate: InvestEstimate; showWhen?: boolean }) {
  const money = (cents: number) => formatCents(cents, estimate.currency);
  const rows: Array<[string, number]> = [
    ["Good case", estimate.goodCents],
    ["Expected", estimate.expectedCents],
    ["Poor case", estimate.poorCents],
  ];
  return (
    <div>
      {showWhen && (
        <p className="mb-3 text-sm text-ink-700">
          Money back <span className="font-semibold text-ink-900">{formatWhen(estimate.returnsAt)}</span>
        </p>
      )}
      <dl className="divide-y divide-sand-200 border-y border-sand-200">
        {rows.map(([label, cents]) => {
          const diff = cents - estimate.amountCents;
          return (
            <div
              key={label}
              className={cn("flex items-baseline justify-between gap-4 py-2.5", label === "Expected" && "-mx-2 rounded-lg border-transparent bg-navy-50 px-2")}
            >
              <dt className={cn("text-sm", label === "Expected" ? "font-semibold text-ink-900" : "text-ink-500")}>{label}</dt>
              <dd className="tabular text-right">
                <span className={cn("text-[15px] text-ink-900", label === "Expected" && "font-semibold")}>{money(cents)}</span>
                <span className={cn("ml-2 text-[13px] sm:text-xs", diff > 0 ? "text-success-700" : diff < 0 ? "text-danger-700" : "text-ink-500")}>
                  {diff === 0 ? "no loss" : `${changeText(cents, estimate.amountCents, money)} ${diff > 0 ? "profit" : "loss"}`}
                </span>
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="mt-2 text-[13px] text-ink-500 sm:text-xs">
        After fees. {estimate.basis === "history_90d" ? "Based on the last 90 days." : "Company forecast: this product has less than 30 days of results."} Estimated,
        not guaranteed.
      </p>
    </div>
  );
}
