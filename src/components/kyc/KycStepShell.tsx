import Link from "next/link";
import type { ReactNode } from "react";
import { IDENTITY_PATH, kycSteps, stepInfo, stepNumber, stepPath } from "@/lib/kyc/steps";
import type { KycStep } from "@/types/kyc";
import { Icon } from "@/components/ui";
import { TaskLayout } from "@/components/app-shell/PageLayout";
import { cn } from "@/lib/utils/cn";
import { KycStepsAside } from "./KycStepsAside";
import { stepLook } from "./KycStepList";

/**
 * The frame of one KYC step: a back button and "Step 2 of 4", a progress bar
 * with each step's name (from tablet up), the step's icon, the question and
 * why we ask, then the form. A short privacy note closes the screen.
 */
export function KycStepShell({ step, children }: { step: KycStep; children: ReactNode }) {
  const n = stepNumber(step);
  const back = n > 1 ? stepPath(kycSteps[n - 2].step) : IDENTITY_PATH;
  const { title, why } = stepInfo(step);
  const look = stepLook[step];

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <Link
          href={back}
          aria-label={n > 1 ? `Back to ${kycSteps[n - 2].title.toLowerCase()}` : "Back to identity check"}
          className="-ml-1 flex size-11 items-center justify-center rounded-full border border-sand-200 bg-white text-ink-700 transition-colors hover:border-navy-300 hover:text-ink-900"
        >
          <Icon name="arrowRight" className="size-[18px] rotate-180" />
        </Link>
        <p className="tabular rounded-full bg-sand-50 px-3 py-1.5 text-xs font-semibold text-ink-700">
          Step {n} <span className="font-normal text-ink-400">of {kycSteps.length}</span>
        </p>
      </div>

      <TaskLayout className="mt-5" aside={<KycStepsAside current={step} />}>
        <StepProgress current={n} />

        <div className="mt-7 flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-green-400 shadow-[0_8px_18px_-8px_rgb(11_31_58/0.6)]">
            <Icon name={look.icon} className="size-[22px]" strokeWidth={1.8} />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink-900">{title}</h1>
            <p className="mt-1 text-[15px] text-ink-500">{why}</p>
          </div>
        </div>

        <div className="mt-7">{children}</div>

        <p className="mt-8 flex items-start gap-2 text-[13px] leading-snug text-ink-400">
          <Icon name="lock" className="mt-0.5 size-4 shrink-0" />
          Only used to check who you are. You can change your answers until you send them.
        </p>
      </TaskLayout>
    </>
  );
}

/** One bar per step: done ones filled, the current one filled with its name in navy. */
function StepProgress({ current }: { current: number }) {
  return (
    <div role="progressbar" aria-label={`Step ${current} of ${kycSteps.length}`} aria-valuemin={1} aria-valuemax={kycSteps.length} aria-valuenow={current}>
      <ol className="grid grid-cols-4 gap-1.5">
        {kycSteps.map((s, i) => {
          const done = i + 1 < current;
          const on = i + 1 === current;
          return (
            <li key={s.step} className="min-w-0">
              <span className="block h-1.5 overflow-hidden rounded-full bg-sand-200">
                <span
                  className={cn("block h-full rounded-full transition-[width] duration-700 ease-luxe", done ? "bg-green-500" : "bg-navy-900")}
                  style={{ width: done || on ? "100%" : "0%" }}
                />
              </span>
              <span
                className={cn(
                  "mt-2 hidden truncate text-xs sm:block",
                  on ? "font-semibold text-navy-900" : done ? "text-green-700" : "text-ink-400",
                )}
              >
                {s.title}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
