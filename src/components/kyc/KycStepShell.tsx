import Link from "next/link";
import type { ReactNode } from "react";
import { IDENTITY_PATH, kycSteps, stepInfo, stepNumber, stepPath } from "@/lib/kyc/steps";
import type { KycStep } from "@/types/kyc";
import { Icon, Stepper } from "@/components/ui";
import { TaskLayout } from "@/components/app-shell/PageLayout";
import { KycStepsAside } from "./KycStepsAside";

/** The frame of one KYC step: back, "Step 2 of 4", the question, and why we ask. */
export function KycStepShell({ step, children }: { step: KycStep; children: ReactNode }) {
  const n = stepNumber(step);
  const back = n > 1 ? stepPath(kycSteps[n - 2].step) : IDENTITY_PATH;
  const { title, why } = stepInfo(step);

  return (
    <>
      <Link href={back} className="-ml-2 inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-ink-500 hover:text-ink-900">
        <Icon name="arrowRight" className="size-4 rotate-180" />
        Back
      </Link>
      <TaskLayout className="mt-2" aside={<KycStepsAside current={step} />}>
        <Stepper current={n} total={kycSteps.length} />
        <h1 className="mt-6 text-2xl font-semibold tracking-[-0.02em] text-ink-900">{title}</h1>
        <p className="mt-1.5 text-[15px] text-ink-500">{why}</p>
        <div className="mt-6">{children}</div>
      </TaskLayout>
    </>
  );
}
