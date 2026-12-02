"use client";

import { LOW_RISK_LOCKS } from "@/lib/invest/invest";
import type { Plan } from "@/types/investment";
import { ChoiceCard, Icon, SegmentedControl, type IconName } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { planLabels } from "@/components/products/planLabels";

const planLines: Record<Plan, { time: string; line: string; icon: IconName; tag: string }> = {
  high_risk: {
    time: "24 hours",
    line: "Your money follows the product's sales for a day. You can make or lose money.",
    icon: "chart",
    tag: "You can lose money",
  },
  low_risk: {
    time: "7 or 15 days",
    line: "Locked for longer, and the money you put in is protected.",
    icon: "shield",
    tag: "Money in protected",
  },
};

/** The plan cards, and the lock choice under them for Low risk. */
export function PlanPicker({
  plans,
  plan,
  onPlan,
  lock,
  onLock,
  error,
}: {
  plans: Plan[];
  plan: Plan | null;
  onPlan: (plan: Plan) => void;
  lock: number;
  onLock: (days: number) => void;
  error?: string;
}) {
  const order = (["low_risk", "high_risk"] as const).filter((p) => plans.includes(p));
  return (
    <div className="space-y-4">
      <fieldset aria-describedby={error ? "invest-plan-error" : undefined}>
        <legend className="text-[15px] font-semibold text-ink-900">Choose a plan</legend>
        <div className={cn("mt-3 grid gap-3", order.length > 1 ? "sm:grid-cols-2" : "grid-cols-1")}>
          {order.map((p) => {
            const high = p === "high_risk";
            return (
              <ChoiceCard
                key={p}
                name="invest-plan"
                checked={p === plan}
                onChange={() => onPlan(p)}
                className="py-4"
                leading={
                  <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", high ? "bg-caution-50 text-caution-700" : "bg-pine-900 text-lime-400")}>
                    <Icon name={planLines[p].icon} className="size-5" />
                  </span>
                }
                title={planLabels[p]}
                detail={<span className="tabular text-sm font-semibold text-pine-700">{planLines[p].time}</span>}
              >
                <span className="mt-1.5 block text-sm text-ink-500">{planLines[p].line}</span>
                <span
                  className={cn(
                    "mt-3 inline-flex w-fit items-center rounded-full px-2.5 py-1 text-xs font-semibold",
                    high ? "bg-caution-50 text-caution-700" : "bg-pine-100 text-pine-700",
                  )}
                >
                  {planLines[p].tag}
                </span>
              </ChoiceCard>
            );
          })}
        </div>
        {error && (
          <p id="invest-plan-error" className="mt-2 text-[13px] font-medium text-danger-700">
            {error}
          </p>
        )}
      </fieldset>

      {plan === "low_risk" && (
        <div className="rounded-2xl border border-pine-100 bg-pine-50/60 p-4">
          <p aria-hidden="true" className="text-sm font-semibold text-ink-900">
            Lock for
          </p>
          <SegmentedControl
            label="Lock for"
            className="mt-2 bg-white!"
            options={LOW_RISK_LOCKS.map((d) => ({ id: String(d), label: `${d} days` }))}
            value={String(lock)}
            onChange={(id) => onLock(Number(id))}
          />
          <p className="mt-3 flex items-start gap-2 text-sm text-ink-700">
            <Icon name="shield" className="mt-0.5 size-4 shrink-0 text-pine-500" />
            Your money is protected. If the product makes a loss, you get back what you put in.
          </p>
        </div>
      )}
      {plan === "high_risk" && (
        <p className="flex items-start gap-2 rounded-2xl border border-caution-50 bg-caution-50/50 p-4 text-sm text-ink-700">
          <Icon name="alert" className="mt-0.5 size-4 shrink-0 text-caution-700" />
          Comes back 24 hours after you invest, with the profit or loss from that day.
        </p>
      )}
    </div>
  );
}
