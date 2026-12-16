import { connection } from "next/server";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getKyc } from "@/lib/api/investor-data";
import { canEdit, IDENTITY_PATH } from "@/lib/kyc/steps";
import type { KycState } from "@/types/kyc";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { ErrorState } from "@/components/ui";

/** Loads the KYC state (GET /kyc) for a signed-in investor, or shows why it couldn't. */
export function KycScreen({ path, children }: { path: string; children: (state: KycState) => ReactNode }) {
  // Start GET /kyc now, alongside the sign-in check, instead of after it; `cache` shares the one request.
  void getKyc();
  return (
    <SignedIn path={path}>
      {() => <KycLoader>{children}</KycLoader>}
    </SignedIn>
  );
}

async function KycLoader({ children }: { children: (state: KycState) => ReactNode }) {
  const res = await getKyc();
  if (!res.ok) return <ErrorState title="Your identity check didn't load" message={res.error.message} />;
  // The status screen reads the clock ("Sent on 3 Dec", "taking longer than a day"): render per request.
  await connection();
  return children(res.data);
}

/**
 * A step screen. Once the check is sent (or approved) the answers can't
 * change, so the step sends the investor back to the status screen.
 */
export function KycStepScreen({ path, children }: { path: string; children: (state: KycState) => ReactNode }) {
  return (
    <KycScreen path={path}>
      {(state) => {
        if (!canEdit(state)) redirect(IDENTITY_PATH);
        return children(state);
      }}
    </KycScreen>
  );
}
