import type { Metadata } from "next";
import { Suspense } from "react";
import { AppPage } from "@/components/app-shell/AppShell";
import { KycReview } from "@/components/kyc/KycReview";
import { KycStepScreen } from "@/components/kyc/KycScreen";
import { KycSkeleton } from "@/components/kyc/KycSkeleton";
import { REVIEW_PATH } from "@/lib/kyc/steps";

export const metadata: Metadata = { title: "Check your answers · Identity check" };

export default function ReviewPage() {
  return (
    <AppPage>
      <Suspense fallback={<KycSkeleton />}>
        <KycStepScreen path={REVIEW_PATH}>{(state) => <KycReview state={state} />}</KycStepScreen>
      </Suspense>
    </AppPage>
  );
}
