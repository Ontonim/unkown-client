"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useSignIn, useVerifyLoginCode } from "@/hooks/auth/useSignIn";
import type { LoginChallenge } from "@/types/account";

/**
 * The sign-in form: username or mobile number, password, "keep me signed in", show password,
 * and after a good sign-in, a short "You're signed in" then the page they
 * wanted. Only same-site paths are followed, never a full URL from the query.
 * With two-step sign-in on, the password is followed by the SMS code (flow F12).
 */
export function useLoginForm(redirect = "/app") {
  const router = useRouter();
  const { signIn, pending: signingIn } = useSignIn();
  const { verify, pending: verifying } = useVerifyLoginCode();
  const [challenge, setChallenge] = useState<LoginChallenge | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password) return setError("Enter your username or mobile number, and your password.");

    const res = await signIn({ username, password, remember });
    if (!res.ok) return setError(res.error.message);
    if ("challengeId" in res.data) {
      setCodeError(null);
      return setChallenge(res.data);
    }
    done();
  }

  async function submitCode(code: string) {
    if (!challenge) return;
    setCodeError(null);
    const res = await verify(challenge.challengeId, code, remember);
    if (!res.ok) return setCodeError(res.error.message);
    done();
  }

  function done() {
    setSignedIn(true);
    const target = redirect.startsWith("/") && !redirect.startsWith("//") ? redirect : "/app";
    setTimeout(() => {
      router.push(target);
      router.refresh();
    }, 900);
  }

  return {
    pending: signingIn || verifying,
    signedIn,
    challenge,
    codeError,
    submitCode,
    backToPassword: () => {
      setChallenge(null);
      setCodeError(null);
    },
    error,
    showPassword,
    toggleShowPassword: () => setShowPassword((s) => !s),
    setShowPassword,
    username,
    setUsername,
    password,
    setPassword,
    remember,
    setRemember,
    handleSubmit,
  };
}
