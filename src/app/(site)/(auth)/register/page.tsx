import { RedirectIfSignedIn } from "@/components/auth/RedirectIfSignedIn";
import { Suspense } from "react";
import type { Metadata } from "next";
import { payoutFeePercent } from "@/data/site";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { RegisterSteps } from "@/components/auth/RegisterSteps";

export const metadata: Metadata = {
  title: "Open an investor account",
  description:
    "Open a Unisonex investor account. We invest your money in vetted businesses abroad and keep 2.5% of the profit.",
};

export default function RegisterPage() {
  return (
    <>
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <AuthShell
        eyebrow="For investors"
        title="Invest abroad,"
        accent="from one account."
        wide
        panel={
          <div className="max-w-md">
            <RegisterSteps current={0} />
            <dl className="mt-8 grid grid-cols-2 gap-6">
              <div>
                <dt className="label-mono text-navy-300">Account fees</dt>
                <dd className="display mt-2 text-4xl text-white">$0</dd>
              </div>
              <div>
                <dt className="label-mono text-navy-300">Fee on profit</dt>
                <dd className="display mt-2 text-4xl text-green-400">
                  {payoutFeePercent}%
                </dd>
              </div>
            </dl>
          </div>
        }
      >
        <RegisterForm />
      </AuthShell>
    </>
  );
}
