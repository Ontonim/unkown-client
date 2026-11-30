import type { Metadata } from "next";
import { Suspense } from "react";
import { AppPage } from "@/components/app-shell/AppShell";
import { DocumentForm } from "@/components/kyc/DocumentForm";
import { KycStepScreen } from "@/components/kyc/KycScreen";
import { KycStepShell } from "@/components/kyc/KycStepShell";
import { KycSkeleton } from "@/components/kyc/KycSkeleton";
import { stepPath } from "@/lib/kyc/steps";

export const metadata: Metadata = { title: "Your ID · Identity check" };

export default function Page() {
  return (
    <AppPage>
      <Suspense fallback={<KycSkeleton />}>
        <KycStepScreen path={stepPath("document")}>
          {(state) => (
            <KycStepShell step="document">
              <DocumentForm state={state} />
            </KycStepShell>
          )}
        </KycStepScreen>
      </Suspense>
    </AppPage>
  );
}
