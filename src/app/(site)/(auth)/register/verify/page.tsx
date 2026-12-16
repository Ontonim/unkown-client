import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterSteps } from "@/components/auth/RegisterSteps";
import { VerifyPhoneForm } from "@/components/auth/VerifyPhoneForm";
import { Icon } from "@/components/ui";

export const metadata: Metadata = {
  title: "Confirm your phone number",
  description: "Enter the code we texted you to finish opening your Unisonex investor account.",
  robots: { index: false },
};

export default function VerifyPage() {
  return (
    <AuthShell
      eyebrow="For investors"
      title="One last step:"
      accent="confirm it's you."
      wide
      panel={
        <div className="max-w-md">
          <RegisterSteps current={1} />
          <p className="mt-8 flex items-start gap-3 text-sm leading-relaxed text-navy-200">
            <Icon name="lock" className="mt-0.5 size-4 shrink-0 text-green-400" />
            We will never ask for this code by phone, email or chat. If someone does, it isn&apos;t us.
          </p>
        </div>
      }
    >
      <VerifyPhoneForm />
    </AuthShell>
  );
}
