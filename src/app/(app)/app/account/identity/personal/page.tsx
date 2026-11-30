import type { Metadata } from "next";
import { Suspense } from "react";
import { AppPage } from "@/components/app-shell/AppShell";
import { PersonalForm } from "@/components/kyc/PersonalForm";
import { KycStepScreen } from "@/components/kyc/KycScreen";
import { KycStepShell } from "@/components/kyc/KycStepShell";
import { KycSkeleton } from "@/components/kyc/KycSkeleton";
import { stepPath } from "@/lib/kyc/steps";

export const metadata: Metadata = { title: "Your details · Identity check" };

export default function Page() {
  return (
    <AppPage>
      <Suspense fallback={<KycSkeleton />}>
        <KycStepScreen path={stepPath("personal")}>
          {(state) => (
            <KycStepShell step="personal">
              <PersonalForm initial={state.personal} />
            </KycStepShell>
          )}
        </KycStepScreen>
      </Suspense>
    </AppPage>
  );
}
