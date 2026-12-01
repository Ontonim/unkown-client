"use client";

import { LOW_RISK_LOCKS } from "@/lib/invest/invest";
import type { Plan } from "@/types/investment";
import { SegmentedControl } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { planLabels } from "@/components/products/planLabels";

const planLines: Record<Plan, { time: string; line: string }> = {
  high_risk: { time: "24 hours", line: "Your money follows the product's sales for a day. You can make or lose money." },
  low_risk: { time: "7 or 15 days", line: "Locked for longer, and the money you put in is protected." },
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
  const order = (["high_risk", "low_risk"] as const).filter((p) => plans.includes(p));
  return (
    <div className="space-y-4">
      <fieldset aria-describedby={error ? "invest-plan-error" : undefined}>
        <legend className="text-[13px] font-medium text-ink-900">Plan</legend>
        <div className={cn("mt-2 grid gap-2", order.length > 1 ? "grid-cols-2" : "grid-cols-1")}>
          {order.map((p) => {
            const on = p === plan;
            return (
              <label
                key={p}
                className={cn(
                  "flex min-h-24 cursor-pointer flex-col rounded-xl border px-4 py-3 transition-colors",
                  on ? "border-pine-900 bg-pine-50" : "border-ink-900/15 hover:border-ink-900/40",
                )}
              >
                <span className="flex items-center gap-2">
                  <input type="radio" name="invest-plan" checked={on} onChange={() => onPlan(p)} className="size-5 accent-pine-900" />
                  <span className="text-[15px] font-semibold text-ink-900">{planLabels[p]}</span>
                </span>
                <span className="mt-1 text-sm font-medium text-ink-700">{planLines[p].time}</span>
                <span className="mt-1 text-xs text-ink-500">{planLines[p].line}</span>
              </label>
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
        <div>
          <p aria-hidden="true" className="text-[13px] font-medium text-ink-900">
            Lock for
          </p>
          <SegmentedControl
            label="Lock for"
            className="mt-2"
            options={LOW_RISK_LOCKS.map((d) => ({ id: String(d), label: `${d} days` }))}
            value={String(lock)}
            onChange={(id) => onLock(Number(id))}
          />
          <p className="mt-3 rounded-xl bg-sand-50 px-4 py-3 text-sm text-ink-700">
            Your money is protected. If the product makes a loss, you get back what you put in.
          </p>
        </div>
      )}
      {plan === "high_risk" && (
        <p className="text-sm text-ink-500">Comes back 24 hours after you invest, with the profit or loss from that day.</p>
      )}
    </div>
  );
}
