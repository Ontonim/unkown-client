"use client";

import Link from "next/link";
import { payoutFeePercent } from "@/data/site";
import { useRegisterForm } from "@/hooks/auth/useRegisterForm";
import { AvailabilityHint, Checkbox, Icon, Field, FormError, PhoneInput, SubmitButton, TextInput, errorProps } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

const linkClass = "font-medium text-ink-900 underline underline-offset-4";

/** Investor accounts only. Companies apply separately at /companies/apply. */
export function RegisterForm() {
  const {
    form,
    set,
    error,
    errors,
    leave,
    usernameState,
    mobileState,
    showPassword,
    toggleShowPassword,
    checks,
    strength,
    passwordsMatch,
    busy,
    handleSubmit,
  } = useRegisterForm();

  const passwordStarted = form.password.length > 0;
  const passwordOk = strength === checks.length;

  return (
    <div>
      <p className="label-mono text-ink-500">Step 1 of 2 · Investor account</p>
      <h1 className="display mt-4 text-4xl text-ink-900 sm:text-5xl">Open your investor account</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-500">
        Already have one?{" "}
        <Link href="/login" className="font-medium text-ink-900 underline decoration-green-500 decoration-2 underline-offset-4">
          Sign in
        </Link>
      </p>

      {/* The brand panel with these figures is desktop only. */}
      <dl className="mt-6 grid grid-cols-2 divide-x divide-ink-900/10 rounded-xl border border-ink-900/10 bg-sand-50 lg:hidden">
        <div className="px-4 py-3">
          <dt className="text-[13px] text-ink-500">Account fees</dt>
          <dd className="display mt-1 text-2xl text-ink-900">$0</dd>
        </div>
        <div className="px-4 py-3">
          <dt className="text-[13px] text-ink-500">Fee on profit</dt>
          <dd className="display mt-1 text-2xl text-green-700">{payoutFeePercent}%</dd>
        </div>
      </dl>

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6 lg:mt-10">
        <div className="space-y-5">
          <Field
            id="reg-username"
            label="Username"
            error={errors.username}
            hint={
              errors.username ? undefined : usernameState.status !== "idle" ? (
                <AvailabilityHint state={usernameState} available="Username is available" />
              ) : (
                "3 to 30 letters, numbers, dots or underscores."
              )
            }
          >
            <TextInput
              id="reg-username"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              maxLength={30}
              value={form.username}
              onChange={(e) => set("username", e.target.value)}
              onBlur={() => leave("username")}
              {...errorProps("reg-username", errors.username)}
            />
          </Field>

          <Field
            id="reg-mobile"
            label="Mobile number"
            error={errors.mobile}
            hint={
              errors.mobile ? undefined : mobileState.status !== "idle" ? (
                <AvailabilityHint state={mobileState} available="Number can be used" />
              ) : (
                "Pick your country code, then type your number. We'll text a code to it."
              )
            }
          >
            <PhoneInput
              id="reg-mobile"
              country={form.mobileCountry}
              onCountryChange={(code) => set("mobileCountry", code)}
              autoComplete="tel-national"
              value={form.mobile}
              onChange={(e) => set("mobile", e.target.value)}
              onBlur={() => leave("mobile")}
              {...errorProps("reg-mobile", errors.mobile)}
            />
          </Field>

          <Field
            id="reg-password"
            label="Password"
            error={errors.password}
            below={
              <div id="pw-rules" className="mt-3">
                <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
                  {checks.map((_, i) => (
                    <span
                      key={i}
                      className={cn(
                        "h-1.5 rounded-full transition-colors duration-300",
                        !passwordStarted
                          ? "bg-sand-200"
                          : passwordOk
                            ? "bg-success-500"
                            : i < strength
                              ? "bg-danger-700"
                              : "bg-danger-700/20",
                      )}
                    />
                  ))}
                </div>
                <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-[13px] font-medium">
                  {checks.map((c) => (
                    <li
                      key={c.label}
                      className={cn(
                        "flex items-center gap-1.5",
                        c.ok ? "text-success-700" : passwordStarted ? "text-danger-700" : "text-ink-500",
                      )}
                    >
                      <Icon name={c.ok ? "check" : passwordStarted ? "x" : "minus"} className="size-3.5" strokeWidth={2.4} />
                      {c.label}
                      <span className="sr-only">{c.ok ? "(met)" : "(not met)"}</span>
                    </li>
                  ))}
                </ul>
              </div>
            }
          >
            <TextInput
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => set("password", e.target.value)}
              onBlur={() => leave("password")}
              placeholder="Create a password"
              className="pr-12"
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? "pw-rules reg-password-error" : "pw-rules"}
            />
            <button
              type="button"
              onClick={toggleShowPassword}
              aria-label={showPassword ? "Hide passwords" : "Show passwords"}
              className="absolute top-1/2 right-0.5 flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-ink-500 hover:text-ink-900"
            >
              <Icon name={showPassword ? "eyeOff" : "eye"} className="size-5" />
            </button>
          </Field>

          <Field
            id="reg-confirm"
            label="Confirm password"
            error={errors.confirmPassword}
            hint={
              !errors.confirmPassword && passwordsMatch && passwordOk ? (
                <span role="status" className="flex items-center gap-1.5 text-success-700">
                  <Icon name="check" className="size-3.5" strokeWidth={2.4} />
                  Passwords match
                </span>
              ) : undefined
            }
          >
            <TextInput
              id="reg-confirm"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={(e) => set("confirmPassword", e.target.value)}
              onBlur={() => leave("confirmPassword")}
              placeholder="Type it again"
              {...errorProps("reg-confirm", errors.confirmPassword)}
            />
          </Field>
        </div>

        <div className="space-y-4 border-t border-ink-900/10 pt-6 text-sm leading-relaxed text-ink-700">
          <Checkbox id="reg-eligible" checked={form.eligible} onChange={(v) => set("eligible", v)} error={errors.eligible}>
            I understand that private investments are illiquid and I could lose the money I invest.
          </Checkbox>
          <Checkbox id="reg-terms" checked={form.terms} onChange={(v) => set("terms", v)} error={errors.terms}>
            I agree to the{" "}
            <Link href="/legal/terms" className={linkClass}>
              Terms
            </Link>
            ,{" "}
            <Link href="/legal/privacy" className={linkClass}>
              Privacy policy
            </Link>{" "}
            and{" "}
            <Link href="/legal/risk-warning" className={linkClass}>
              Risk warning
            </Link>
            .
          </Checkbox>
        </div>

        {error && <FormError>{error}</FormError>}

        <SubmitButton busy={busy} busyLabel="Sending your code…">
          Text me a code
          <Icon name="arrowRight" className="size-4 transition-transform group-hover:translate-x-0.5" />
        </SubmitButton>

        <p className="flex items-center gap-2 text-[13px] text-ink-500">
          <Icon name="lock" className="size-4 shrink-0" />
          Your details are encrypted and never sold.
        </p>
      </form>

      <p className="mt-8 border-t border-ink-900/10 pt-6 text-[15px] leading-relaxed text-ink-500">
        Raising money for a business?{" "}
        <Link href="/companies/apply" className={linkClass}>
          Apply as a company
        </Link>
      </p>
    </div>
  );
}
