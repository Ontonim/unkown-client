import { Fragment } from "react";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

const STEPS = ["Plan and amount", "Review", "Done"] as const;

/** Where the investor is in Invest: three named steps, so they know how far is left. */
export function InvestSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol aria-label={`Step ${current} of ${STEPS.length}`} className="flex items-center gap-2">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const done = n < current;
        const on = n === current;
        return (
          <Fragment key={label}>
            {i > 0 && <li aria-hidden="true" className={cn("h-0.5 min-w-4 flex-1 rounded-full", n <= current ? "bg-pine-500" : "bg-sand-200")} />}
            <li aria-current={on ? "step" : undefined} className="flex shrink-0 items-center gap-2">
              <span
                className={cn(
                  "tabular flex size-7 items-center justify-center rounded-full text-xs font-semibold",
                  done ? "bg-pine-500 text-white" : on ? "bg-pine-900 text-lime-400" : "border border-sand-300 text-ink-400",
                )}
              >
                {done ? <Icon name="check" className="size-3.5" strokeWidth={2.6} /> : n}
              </span>
              <span className={cn("text-xs font-semibold sm:text-sm", on ? "text-ink-900" : done ? "text-pine-700" : "text-ink-400", !on && "hidden sm:inline")}>
                {label}
              </span>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
