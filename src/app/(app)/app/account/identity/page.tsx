import type { Metadata } from "next";
import { Suspense } from "react";
import { AppPage } from "@/components/app-shell/AppShell";
import { KycScreen } from "@/components/kyc/KycScreen";
import { KycSkeleton } from "@/components/kyc/KycSkeleton";
import { KycStatusView } from "@/components/kyc/KycStatusView";
import { IDENTITY_PATH } from "@/lib/kyc/steps";

export const metadata: Metadata = { title: "Identity check" };

export default function IdentityPage() {
  return (
    <AppPage>
      <Suspense fallback={<KycSkeleton />}>
        <KycScreen path={IDENTITY_PATH}>{(state) => <KycStatusView state={state} />}</KycScreen>
      </Suspense>
    </AppPage>
  );
}
