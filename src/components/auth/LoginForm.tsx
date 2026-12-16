"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Icon, Field, FormError, SubmitButton, TextInput } from "@/components/ui";
import { useLoginForm } from "@/hooks/auth/useLoginForm";
import { LoginCodeStep } from "./LoginCodeStep";

export function LoginFormWithParams() {
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") ?? "/app";
  return <LoginForm redirect={redirect} />;
}

/** A typed value that looks like a phone number: digits, maybe a leading +, spaces or dashes. */
const looksLikeMobile = (v: string) => /^\+?[\d\s-]{3,}$/.test(v.trim());

/** Sign-in: username or mobile number and password, then the SMS code when two-step sign-in is on. */
export function LoginForm({ redirect = "/app" }: { redirect?: string }) {
  const {
    pending,
    signedIn,
    error,
    showPassword,
    setShowPassword,
    username,
    setUsername,
    password,
    setPassword,
    remember,
    setRemember,
    handleSubmit,
    challenge,
    codeError,
    submitCode,
    backToPassword,
  } = useLoginForm(redirect);

  if (signedIn) {
    return (
      <div role="status" className="animate-fade-in">
        <span className="flex size-12 items-center justify-center rounded-full bg-green-700 text-white">
          <Icon name="check" className="size-6" strokeWidth={2.4} />
        </span>
        <h1 className="display mt-8 text-4xl text-ink-900">You&apos;re signed in.</h1>
        <p className="mt-3 text-ink-500">Taking you to your portfolio…</p>
      </div>
    );
  }

  if (challenge) {
    return <LoginCodeStep challenge={challenge} busy={pending} error={codeError} onSubmit={(code) => void submitCode(code)} onBack={backToPassword} />;
  }

  return (
    <div>
      <p className="label-mono text-ink-500">Investor portal</p>
      <h1 className="display mt-4 text-4xl text-ink-900 sm:text-5xl">Sign in to Unisonex</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-500">Access your portfolio, data rooms and statements.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-10 space-y-5">
        <Field id="login-username" label="Username or mobile number" hint="Your username, or the mobile number you signed up with, starting with + and your country code.">
          {/* One field for both: the icon turns into a phone once it looks like a number. */}
          <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-400">
            <Icon
              key={looksLikeMobile(username) ? "phone" : "user"}
              name={looksLikeMobile(username) ? "phone" : "user"}
              className="animate-pop size-[18px]"
            />
          </span>
          <TextInput
            id="login-username"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username or mobile number"
            className="pl-11"
            aria-invalid={!!error && !username.trim() ? true : undefined}
          />
        </Field>

        <Field
          id="login-password"
          label="Password"
          aside={
            // TODO: point to the password-reset flow once it exists.
            <Link href="/faq" className="text-[13px] text-ink-500 hover:text-ink-900">
              Forgot password?
            </Link>
          }
        >
          <TextInput
            id="login-password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            className="pr-12"
            aria-invalid={!!error && !password ? true : undefined}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-ink-400 hover:text-ink-900"
          >
            <Icon name={showPassword ? "eyeOff" : "eye"} className="size-5" />
          </button>
        </Field>

        <label className="flex cursor-pointer items-center gap-3 text-sm text-ink-700">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="size-4 rounded accent-navy-900"
          />
          Keep me signed in on this device
        </label>

        {error && <FormError>{error}</FormError>}

        <div className="pt-2">
          <SubmitButton busy={pending} busyLabel="Signing in…">
            Sign in
            <Icon name="arrowRight" className="size-4 transition-transform group-hover:translate-x-0.5" />
          </SubmitButton>
        </div>
      </form>

      <p className="mt-10 border-t border-ink-900/10 pt-6 text-sm text-ink-500">
        New to Unisonex?{" "}
        <Link href="/register" className="font-medium text-ink-900 underline decoration-green-500 decoration-2 underline-offset-4">
          Open an account
        </Link>
      </p>

      <p className="label-mono mt-6 flex items-center gap-2 text-ink-400">
        <Icon name="lock" className="size-3.5" />
        Encrypted connection
      </p>
    </div>
  );
}
