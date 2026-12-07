import { RedirectIfSignedIn } from "@/components/auth/RedirectIfSignedIn";
import { Suspense } from "react";
import type { Metadata } from "next";
import { payoutFeePercent } from "@/data/site";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Open an investor account",
  description:
    "Open a Unisonex investor account. We invest your money in vetted businesses abroad and keep 2.5% of the profit.",
};

const steps = [
  ["Create your account", "Two minutes. No fees to open or hold an account."],
  [
    "Verify your identity",
    "Bank-grade ID check, usually done in about ten minutes.",
  ],
  [
    "Choose a business",
    "We invest your money in it and send you the profit, minus our fee.",
  ],
];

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
            <ol className="border-t border-white/10">
              {steps.map(([title, body], i) => (
                <li
                  key={title}
                  className="grid grid-cols-[2.5rem_1fr] border-b border-white/10 py-5"
                >
                  <span className="label-mono pt-1 text-green-400 tabular">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>
                    <span className="block font-medium text-white">
                      {title}
                    </span>
                    <span className="mt-1 block text-sm text-navy-200">
                      {body}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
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
