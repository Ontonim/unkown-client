import type { Metadata } from "next";
import { Suspense } from "react";
import { AppPage } from "@/components/app-shell/AppShell";
import { KycScreen } from "@/components/kyc/KycScreen";
import { KycSkeleton } from "@/components/kyc/KycSkeleton";
import { KycStatusView } from "@/components/kyc/KycStatusView";
import { RememberKycProduct } from "@/components/kyc/RememberKycProduct";
import { IDENTITY_PATH } from "@/lib/kyc/steps";

export const metadata: Metadata = { title: "Identity check" };

export default function IdentityPage() {
  return (
    <AppPage>
      {/* `?product=` when the investor came from a product: the approval links back to it (flow F2). */}
      <Suspense fallback={null}>
        <RememberKycProduct />
      </Suspense>
      <Suspense fallback={<KycSkeleton />}>
        <KycScreen path={IDENTITY_PATH}>{(state) => <KycStatusView state={state} />}</KycScreen>
      </Suspense>
    </AppPage>
  );
}
