"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useSignIn } from "@/hooks/auth/useSignIn";

/**
 * The sign-in form: username, password, "keep me signed in", show password,
 * and after a good sign-in, a short "You're signed in" then the page they
 * wanted. Only same-site paths are followed, never a full URL from the query.
 */
export function useLoginForm(redirect = "/app") {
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
    const target = redirect.startsWith("/") && !redirect.startsWith("//") ? redirect : "/app";
    setTimeout(() => {
      router.push(target);
      router.refresh();
    }, 900);
  }

  return {
    pending,
    signedIn,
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
