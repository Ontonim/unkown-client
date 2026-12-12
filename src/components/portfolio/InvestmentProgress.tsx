import { roundDate } from "@/lib/invest/round";
import type { InvestmentStep } from "@/types/investment";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/**
 * A round investment's steps, invested to payout. Low risk: invested, funding
 * closed, sent to the company, the work, paid back, payout. High risk:
 * invested, slot running, slot ended, payout. Only dates; no amounts of the
 * company's or the platform's.
 */
export function InvestmentProgress({ steps }: { steps: InvestmentStep[] }) {
  if (!steps.length) return null;
  return (
    <section aria-labelledby="progress-title" className="rounded-2xl border border-sand-200 p-5">
      <h2 id="progress-title" className="text-lg font-semibold text-ink-900">
        Progress
      </h2>
      <ol className="mt-4 space-y-3">
        {steps.map((s) => (
          <li key={s.key} className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className={cn(
                "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
                s.state === "done" ? "bg-navy-500 text-white" : s.state === "now" ? "bg-green-400 text-navy-950" : "border border-sand-300",
              )}
            >
              {s.state === "done" && <Icon name="check" className="size-3" strokeWidth={2.6} />}
            </span>
            <span className="min-w-0 text-sm">
              <span className={cn("font-medium", s.state === "next" ? "text-ink-500" : "text-ink-900")}>{s.label}</span>
              {s.state === "now" && <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-navy-900">Now</span>}
              <span className="sr-only">{s.state === "done" ? ", done" : s.state === "now" ? ", in progress" : ", still to come"}</span>
              {s.at && <span className="tabular block text-[13px] text-ink-500 sm:text-xs">{roundDate(s.at)}</span>}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
