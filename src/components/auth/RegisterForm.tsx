"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { useRegisterInvestor } from "@/hooks/auth/useRegisterInvestor";
import { Icon, Field, FormError, SubmitButton, TextInput } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { isUsername, passwordRules, toBdMobile } from "@/lib/utils/validation";

/** Investor accounts only. Companies apply separately at /companies/apply. */
export function RegisterForm() {
  const router = useRouter();
  const { register, pending } = useRegisterInvestor();
  const [navigating, startNavigation] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    username: "",
    mobile: "",
    password: "",
    confirmPassword: "",
    eligible: false,
    terms: false,
  });

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setFieldErrors((e) => {
      if (!(key in e)) return e;
      const next = { ...e };
      delete next[key];
      return next;
    });
  };
  const checks = passwordRules(form.password);
  const strength = checks.filter((c) => c.ok).length;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    if (!form.username || !form.mobile || !form.password || !form.confirmPassword) {
      return setError("Please complete every field.");
    }
    if (!isUsername(form.username)) return setError("Your username can use 3 to 30 letters, numbers, dots or underscores.");
    if (!toBdMobile(form.mobile)) return setError("Enter a Bangladesh mobile number, e.g. 01712 345678.");
    if (strength < checks.length) return setError("Choose a password that meets all three rules.");
    if (form.password !== form.confirmPassword) return setError("The two passwords don't match.");
    if (!form.eligible || !form.terms) return setError("Please confirm both statements to continue.");

    const res = await register({
      username: form.username,
      mobile: form.mobile,
      password: form.password,
      confirmPassword: form.confirmPassword,
      acceptedRiskWarning: form.eligible,
      acceptedTerms: form.terms,
    });
    if (!res.ok) {
      setFieldErrors(res.error.fields ?? {});
      return setError(res.error.message);
    }

    // The hook saved the pending registration; the verify page reads it back.
    startNavigation(() => router.push("/register/verify"));
  }

  return (
    <div>
      <p className="label-mono text-ink-500">Step 1 of 2 · Investor account</p>
      <h1 className="display mt-4 text-4xl text-ink-900 sm:text-5xl">Open your investor account</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-500">
        Already have one?{" "}
        <Link href="/login" className="font-medium text-ink-900 underline decoration-lime-500 decoration-2 underline-offset-4">
          Sign in
        </Link>
      </p>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-500">
        Raising money for a business?{" "}
        <Link href="/companies/apply" className="font-medium text-ink-900 underline underline-offset-4">
          Apply as a company
        </Link>
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-10 space-y-8">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field id="reg-username" label="Username">
            <TextInput
              id="reg-username"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={30}
              value={form.username}
              onChange={(e) => set("username", e.target.value)}
              placeholder="e.g. amina_rahman"
              aria-invalid={fieldErrors.username ? true : undefined}
            />
          </Field>

          <Field id="reg-mobile" label="Mobile number">
            <TextInput
              id="reg-mobile"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              value={form.mobile}
              onChange={(e) => set("mobile", e.target.value)}
              placeholder="01712 345678"
              aria-invalid={fieldErrors.mobile ? true : undefined}
            />
          </Field>

          <Field id="reg-password" label="Password">
            <TextInput
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => set("password", e.target.value)}
              placeholder="Create a password"
              className="pr-12"
              aria-describedby="pw-rules"
              aria-invalid={fieldErrors.password ? true : undefined}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide passwords" : "Show passwords"}
              className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-ink-400 hover:text-ink-900"
            >
              <Icon name={showPassword ? "eyeOff" : "eye"} className="size-5" />
            </button>
          </Field>

          <Field id="reg-confirm" label="Confirm password">
            <TextInput
              id="reg-confirm"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={(e) => set("confirmPassword", e.target.value)}
              placeholder="Type it again"
              aria-invalid={fieldErrors.confirmPassword ? true : undefined}
            />
          </Field>

          <div id="pw-rules" className="-mt-2 sm:col-span-2">
            <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
              {checks.map((_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-1 rounded-full transition-colors duration-300",
                    i < strength ? (strength === 3 ? "bg-success-500" : "bg-lime-500") : "bg-sand-200",
                  )}
                />
              ))}
            </div>
            <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1">
              {checks.map((c) => (
                <li
                  key={c.label}
                  className={cn("label-mono flex items-center gap-1.5", c.ok ? "text-success-700" : "text-ink-400")}
                >
                  <Icon name={c.ok ? "check" : "minus"} className="size-3" strokeWidth={2.4} />
                  {c.label}
                  <span className="sr-only">{c.ok ? "(met)" : "(not met)"}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="space-y-4 border-t border-ink-900/10 pt-6 text-sm leading-relaxed text-ink-700">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={form.eligible}
              onChange={(e) => set("eligible", e.target.checked)}
              className="mt-0.5 size-4 shrink-0 rounded accent-pine-900"
            />
            <span>
              I understand that private investments are illiquid and I could lose the money I invest.
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={form.terms}
              onChange={(e) => set("terms", e.target.checked)}
              className="mt-0.5 size-4 shrink-0 rounded accent-pine-900"
            />
            <span>
              I agree to the{" "}
              <Link href="/legal/terms" className="font-medium text-ink-900 underline underline-offset-4">
                Terms
              </Link>
              ,{" "}
              <Link href="/legal/privacy" className="font-medium text-ink-900 underline underline-offset-4">
                Privacy policy
              </Link>{" "}
              and{" "}
              <Link href="/legal/risk-warning" className="font-medium text-ink-900 underline underline-offset-4">
                Risk warning
              </Link>
              .
            </span>
          </label>
        </div>

        {error && <FormError>{error}</FormError>}

        <SubmitButton busy={pending || navigating} busyLabel="Sending your code…">
          Continue
          <Icon name="arrowRight" className="size-4 transition-transform group-hover:translate-x-0.5" />
        </SubmitButton>

        <p className="label-mono flex items-center gap-2 text-ink-400">
          <Icon name="lock" className="size-3.5" />
          Your details are encrypted and never sold
        </p>
      </form>
    </div>
  );
}
