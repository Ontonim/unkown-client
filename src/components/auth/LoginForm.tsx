"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon, Field, FormError, SubmitButton, TextInput } from "@/components/ui";
import { useSignIn } from "@/hooks/auth/useSignIn";

export function LoginFormWithParams() {
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") ?? "/app";
  return <LoginForm redirect={redirect} />;
}

/** One-step sign-in: username and password. The phone is confirmed once, at registration. */
export function LoginForm({ redirect = "/app" }: { redirect?: string }) {
  const router = useRouter();
  const { signIn, pending } = useSignIn();
  const [signedIn, setSignedIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password) return setError("Enter your username and password.");

    const res = await signIn({ username, password, remember });
    if (!res.ok) return setError(res.error.message);

    setSignedIn(true);
    // Only follow same-site paths, never a full URL from the query string.
    const target = redirect.startsWith("/") && !redirect.startsWith("//") ? redirect : "/app";
    setTimeout(() => {
      router.push(target);
      router.refresh();
    }, 900);
  }

  if (signedIn) {
    return (
      <div role="status" className="animate-fade-in">
        <span className="flex size-12 items-center justify-center rounded-full bg-lime-400 text-pine-950">
          <Icon name="check" className="size-6" strokeWidth={2.4} />
        </span>
        <h1 className="display mt-8 text-4xl text-ink-900">You&apos;re signed in.</h1>
        <p className="mt-3 text-ink-500">Taking you to your portfolio…</p>
      </div>
    );
  }

  return (
    <div>
      <p className="label-mono text-ink-500">Investor portal</p>
      <h1 className="display mt-4 text-4xl text-ink-900 sm:text-5xl">Sign in to Vestora</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-500">Access your portfolio, data rooms and statements.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-10 space-y-5">
        <Field id="login-username" label="Username">
          <TextInput
            id="login-username"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Your username"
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
            className="size-4 rounded accent-pine-900"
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
        New to Vestora?{" "}
        <Link href="/register" className="font-medium text-ink-900 underline decoration-lime-500 decoration-2 underline-offset-4">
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
