import type { Metadata } from "next";
import { Suspense } from "react";
import { AppPage } from "@/components/app-shell/AppShell";
import { AddressForm } from "@/components/kyc/AddressForm";
import { KycStepScreen } from "@/components/kyc/KycScreen";
import { KycStepShell } from "@/components/kyc/KycStepShell";
import { KycSkeleton } from "@/components/kyc/KycSkeleton";
import { stepPath } from "@/lib/kyc/steps";

export const metadata: Metadata = { title: "Your address · Identity check" };

export default function Page() {
  return (
    <AppPage>
      <Suspense fallback={<KycSkeleton />}>
        <KycStepScreen path={stepPath("address")}>
          {(state) => (
            <KycStepShell step="address">
              <AddressForm initial={state.address} defaultCountry={state.personal?.nationality} />
            </KycStepShell>
          )}
        </KycStepScreen>
      </Suspense>
    </AppPage>
  );
}
