import type { TimelineStep } from "@/lib/portfolio/portfolio";
import { formatStamp, formatWhen } from "@/lib/wallet/format";
import { cn } from "@/lib/utils/cn";

/**
 * What has happened to an investment, oldest first, as a vertical line of
 * dots. The step still to come (Returns or Unlocks) is hollow and says when.
 */
export function InvestmentTimeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className="relative">
      {steps.map((step, i) => (
        <li key={step.key} className="relative flex gap-3 pb-5 last:pb-0">
          {i < steps.length - 1 && <span aria-hidden="true" className="absolute top-4 left-[7px] h-full w-px bg-sand-200" />}
          <span
            aria-hidden="true"
            className={cn("relative mt-1 size-[15px] shrink-0 rounded-full border-2", step.upcoming ? "border-ink-500 bg-white" : "border-navy-900 bg-navy-900")}
          />
          <span className="min-w-0">
            <span className={cn("block text-[15px]", step.upcoming ? "text-ink-700" : "font-medium text-ink-900")}>
              {step.label}
              {step.upcoming && <span className="sr-only"> (still to come)</span>}
            </span>
            <span className="tabular block text-xs text-ink-500">{step.upcoming ? formatWhen(step.at) : formatStamp(step.at)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
