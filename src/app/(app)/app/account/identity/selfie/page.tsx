import type { Metadata } from "next";
import { Suspense } from "react";
import { AppPage } from "@/components/app-shell/AppShell";
import { SelfieForm } from "@/components/kyc/SelfieForm";
import { KycStepScreen } from "@/components/kyc/KycScreen";
import { KycStepShell } from "@/components/kyc/KycStepShell";
import { KycSkeleton } from "@/components/kyc/KycSkeleton";
import { stepPath } from "@/lib/kyc/steps";

export const metadata: Metadata = { title: "A photo of you · Identity check" };

export default function Page() {
  return (
    <AppPage>
      <Suspense fallback={<KycSkeleton />}>
        <KycStepScreen path={stepPath("selfie")}>
          {(state) => (
            <KycStepShell step="selfie">
              <SelfieForm state={state} />
            </KycStepShell>
          )}
        </KycStepScreen>
      </Suspense>
    </AppPage>
  );
}
