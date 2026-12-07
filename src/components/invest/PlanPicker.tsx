"use client";

import { LOW_RISK_LOCKS } from "@/lib/invest/invest";
import type { Plan } from "@/types/investment";
import { ChoiceCard, Icon, SegmentedControl, type IconName } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { planLabels } from "@/components/products/planLabels";

/**
 * What each plan means, said once: the line says how it works, the tag is the
 * risk at a glance. Low risk protects what was put in; only High risk can lose it.
 */
export const planLines: Record<Plan, { time: string; line: string; icon: IconName; tag: string }> = {
  high_risk: {
    time: "24 hours",
    line: "Your money follows the product's sales for a day, and comes back with that day's profit or loss.",
    icon: "chart",
    tag: "You can lose money",
  },
  low_risk: {
    time: "7 or 15 days",
    line: "Locked for longer. If the product makes a loss, you still get back what you put in.",
    icon: "shield",
    tag: "What you put in is protected",
  },
};

function PlanIcon({ plan, className }: { plan: Plan; className?: string }) {
  const high = plan === "high_risk";
  return (
    <span
      className={cn("flex shrink-0 items-center justify-center rounded-xl", high ? "bg-caution-50 text-caution-700" : "bg-navy-900 text-green-400", className)}
    >
      <Icon name={planLines[plan].icon} className="size-5" />
    </span>
  );
}

function PlanTag({ plan }: { plan: Plan }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-full px-2.5 py-1 text-xs font-semibold",
        plan === "high_risk" ? "bg-caution-50 text-caution-700" : "bg-navy-100 text-navy-700",
      )}
    >
      {planLines[plan].tag}
    </span>
  );
}

/** "Lock for 7 days / 15 days": Low risk's one extra choice. */
function LockChoice({ lock, onLock, onTint, className }: { lock: number; onLock: (days: number) => void; onTint?: boolean; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-2", className)}>
      <p aria-hidden="true" className="text-sm font-semibold text-ink-900">
        Lock for
      </p>
      <SegmentedControl
        label="Lock for"
        className={onTint ? "bg-white!" : undefined}
        options={LOW_RISK_LOCKS.map((d) => ({ id: String(d), label: `${d} days` }))}
        value={String(lock)}
        onChange={(id) => onLock(Number(id))}
      />
    </div>
  );
}

/**
 * The plan, and the lock choice under it for Low risk. With two plans they
 * are cards to choose from; with one there is nothing to choose, so it is a
 * short summary and the amount comes up the screen.
 */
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
  const only = order.length === 1 ? order[0] : null;

  return (
    <div className="space-y-4">
      {only ? (
        <section aria-labelledby="invest-plan-title" className="flex items-start gap-3 rounded-2xl border border-sand-200 bg-white p-4">
          <PlanIcon plan={only} className="size-10" />
          <div className="min-w-0 flex-1">
            <h2 id="invest-plan-title" className="text-[15px] font-semibold text-ink-900">
              {planLabels[only]} plan
              {only === "high_risk" && <span className="tabular font-medium text-navy-700"> · 24 hours</span>}
            </h2>
            {only === "low_risk" ? (
              <>
                <p className="mt-1 text-sm text-ink-500">If the product makes a loss, you still get back what you put in.</p>
                {/* The one choice left: how long, in the same card. */}
                <LockChoice lock={lock} onLock={onLock} className="mt-3 border-t border-sand-200 pt-3" />
              </>
            ) : (
              <>
                <p className="mt-1 text-sm text-ink-500">{planLines[only].line}</p>
                <p className="mt-2.5">
                  <PlanTag plan={only} />
                </p>
              </>
            )}
          </div>
        </section>
      ) : (
        <fieldset aria-describedby={error ? "invest-plan-error" : undefined}>
          <legend className="text-[15px] font-semibold text-ink-900">Choose a plan</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {order.map((p) => (
              <ChoiceCard
                key={p}
                name="invest-plan"
                checked={p === plan}
                onChange={() => onPlan(p)}
                className="py-4"
                leading={<PlanIcon plan={p} className="size-11" />}
                title={planLabels[p]}
                detail={<span className="tabular text-sm font-semibold text-navy-700">{planLines[p].time}</span>}
              >
                <span className="mt-1.5 block text-sm text-ink-500">{planLines[p].line}</span>
                <span className="mt-3 block">
                  <PlanTag plan={p} />
                </span>
              </ChoiceCard>
            ))}
          </div>
          {error && (
            <p id="invest-plan-error" className="mt-2 text-[13px] font-medium text-danger-700">
              {error}
            </p>
          )}
        </fieldset>
      )}

      {!only && plan === "low_risk" && (
        <div className="rounded-2xl border border-navy-100 bg-navy-50/60 p-4">
          <LockChoice lock={lock} onLock={onLock} onTint />
        </div>
      )}
    </div>
  );
}
