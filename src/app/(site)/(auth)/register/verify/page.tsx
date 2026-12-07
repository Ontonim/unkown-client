import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { VerifyPhoneForm } from "@/components/auth/VerifyPhoneForm";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = {
  title: "Confirm your phone number",
  description: "Enter the code we texted you to finish opening your Unisonex investor account.",
  robots: { index: false },
};

const steps = [
  { title: "Your details", body: "Username, mobile number and password.", state: "done" },
  { title: "Confirm your phone", body: "A short code by text message, so only you can use this account.", state: "current" },
  { title: "Identity check", body: "After you sign in. Usually about ten minutes.", state: "next" },
] as const;

export default function VerifyPage() {
  return (
    <AuthShell
      eyebrow="For investors"
      title="One last step:"
      accent="confirm it's you."
      wide
      panel={
        <div className="max-w-md">
          <ol className="border-t border-white/10">
            {steps.map((s, i) => (
              <li key={s.title} className="grid grid-cols-[2.5rem_1fr] border-b border-white/10 py-5">
                <span
                  className={cn(
                    "mt-0.5 flex size-6 items-center justify-center rounded-full text-[11px] tabular",
                    s.state === "done" && "bg-green-400 text-navy-950",
                    s.state === "current" && "border border-green-400 text-green-400",
                    s.state === "next" && "border border-white/25 text-navy-200",
                  )}
                >
                  {s.state === "done" ? <Icon name="check" className="size-3.5" strokeWidth={3} /> : i + 1}
                </span>
                <span>
                  <span className={cn("block font-medium", s.state === "next" ? "text-navy-200" : "text-white")}>
                    {s.title}
                  </span>
                  <span className="mt-1 block text-sm text-navy-200">{s.body}</span>
                </span>
              </li>
            ))}
          </ol>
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
