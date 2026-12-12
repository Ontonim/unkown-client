import Link from "next/link";
import { isStepDone, kycSteps, stepPath } from "@/lib/kyc/steps";
import type { KycState, KycStep } from "@/types/kyc";
import { Icon, type IconName } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/** What each step is about, in a few words, with its icon. */
export const stepLook: Record<KycStep, { icon: IconName; summary: string }> = {
  personal: { icon: "user", summary: "Name, date of birth, nationality" },
  address: { icon: "pin", summary: "Where you live now" },
  document: { icon: "document", summary: "Passport, ID card or licence" },
  selfie: { icon: "camera", summary: "A quick photo of your face" },
};

type RowState = "done" | "redo" | "next" | "todo";

/**
 * The four steps as a card: how many are done, then one row per step joined
 * by a line, each with its icon, what it asks for and where it stands. Rows
 * link to their step while the answers can change.
 */
export function KycStepList({ state, editable }: { state: KycState; editable: boolean }) {
  const redo = state.status === "rejected" ? state.rejection?.redoStep : undefined;
  const states: RowState[] = [];
  let nextMarked = false;
  for (const { step } of kycSteps) {
    if (step === redo) states.push("redo");
    else if (isStepDone(state, step)) states.push("done");
    else if (!nextMarked && editable) {
      states.push("next");
      nextMarked = true;
    } else states.push("todo");
  }
  if (redo) states.forEach((s, i) => s === "next" && (states[i] = "todo"));
  const doneCount = states.filter((s) => s === "done").length;

  return (
    <section aria-label="Steps" className="overflow-hidden rounded-3xl border border-sand-200 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-sand-100 px-5 pt-4 pb-3.5">
        <p className="text-sm font-semibold text-ink-900">Your steps</p>
        <p className="tabular text-xs font-medium text-ink-500">
          {doneCount} of {kycSteps.length} done
        </p>
      </div>
      <div className="px-5 pt-3" aria-hidden="true">
        <div className="h-1.5 overflow-hidden rounded-full bg-sand-100">
          <div
            className="h-full rounded-full bg-green-500 transition-[width] duration-700 ease-luxe"
            style={{ width: `${(doneCount / kycSteps.length) * 100}%` }}
          />
        </div>
      </div>
      <ol className="px-2 py-2">
        {kycSteps.map(({ step, title }, i) => {
          const s = states[i];
          const look = stepLook[step];
          const last = i === kycSteps.length - 1;
          const row = (
            <>
              <span className="relative flex flex-col items-center self-stretch">
                <span
                  className={cn(
                    "relative z-10 flex size-10 shrink-0 items-center justify-center rounded-2xl transition-colors",
                    s === "done" && "bg-green-100 text-green-800",
                    s === "redo" && "bg-danger-50 text-danger-700",
                    s === "next" && "bg-navy-900 text-green-400 shadow-[0_6px_14px_-6px_rgb(11_31_58/0.6)]",
                    s === "todo" && "bg-sand-100 text-ink-500",
                  )}
                >
                  {s === "done" ? <Icon name="check" className="size-[18px]" strokeWidth={2.6} /> : <Icon name={look.icon} className="size-[18px]" strokeWidth={1.8} />}
                </span>
                {!last && (
                  <span aria-hidden="true" className={cn("absolute top-11 -bottom-3 w-0.5 rounded-full", s === "done" ? "bg-green-300" : "bg-sand-200")} />
                )}
              </span>
              <span className="min-w-0 flex-1 py-0.5">
                <span className="flex items-center gap-2">
                  <span className="text-[15px] font-semibold text-ink-900">{title}</span>
                  <span className="sr-only">, step {i + 1}</span>
                </span>
                <span className={cn("mt-0.5 block text-[13px]", s === "redo" ? "font-medium text-danger-700" : "text-ink-500")}>
                  {s === "redo" ? "Needs to be done again" : look.summary}
                </span>
              </span>
              <StatusPill state={s} />
              {editable && <Icon name="chevronRight" className="size-4 shrink-0 text-ink-400 transition-transform group-hover:translate-x-0.5" />}
            </>
          );
          return (
            <li key={step}>
              {editable ? (
                <Link
                  href={stepPath(step)}
                  aria-current={s === "next" ? "step" : undefined}
                  className="group flex items-center gap-3.5 rounded-2xl px-3 py-3 transition-colors hover:bg-sand-50"
                >
                  {row}
                </Link>
              ) : (
                <div className="flex items-center gap-3.5 px-3 py-3">{row}</div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function StatusPill({ state }: { state: RowState }) {
  if (state === "done") return <span className="shrink-0 rounded-full bg-green-50 px-2.5 py-1 text-[11px] font-semibold text-green-800">Done</span>;
  if (state === "redo") return <span className="shrink-0 rounded-full bg-danger-50 px-2.5 py-1 text-[11px] font-semibold text-danger-700">Fix</span>;
  if (state === "next") return <span className="shrink-0 rounded-full bg-navy-50 px-2.5 py-1 text-[11px] font-semibold text-navy-800">Next</span>;
  return null;
}
