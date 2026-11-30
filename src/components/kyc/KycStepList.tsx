import Link from "next/link";
import { isStepDone, kycSteps, stepPath } from "@/lib/kyc/steps";
import type { KycState } from "@/types/kyc";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/** The four steps with a tick for each one saved. Rows link to their step while the answers can change. */
export function KycStepList({ state, editable }: { state: KycState; editable: boolean }) {
  const redo = state.status === "rejected" ? state.rejection?.redoStep : undefined;
  return (
    <ol className="divide-y divide-sand-200 rounded-2xl border border-sand-200">
      {kycSteps.map(({ step, title }, i) => {
        const done = isStepDone(state, step) && step !== redo;
        const row = (
          <>
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                done ? "bg-pine-900 text-white" : step === redo ? "bg-danger-50 text-danger-700" : "border border-ink-900/20 text-ink-500",
              )}
            >
              {done ? <Icon name="check" className="size-3.5" strokeWidth={3} /> : i + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-ink-900">{title}</span>
              <span className={cn("block text-xs", step === redo ? "text-danger-700" : "text-ink-500")}>
                {step === redo ? "Needs to be done again" : done ? "Saved" : "To do"}
              </span>
            </span>
            {editable && <Icon name="chevronRight" className="size-4 text-ink-400" />}
          </>
        );
        return (
          <li key={step}>
            {editable ? (
              <Link href={stepPath(step)} className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-sand-50">
                {row}
              </Link>
            ) : (
              <div className="flex min-h-14 items-center gap-3 px-4 py-3">{row}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
