"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useRegisterInvestor } from "@/hooks/auth/useRegisterInvestor";
import { isUsername, passwordRules, toBdMobile } from "@/lib/utils/validation";

/**
 * The investor registration form: its fields, the password rules as they are
 * met, the checks before sending, and the move to /register/verify once the
 * code is on its way.
 */
export function useRegisterForm() {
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

  return {
    form,
    set,
    error,
    fieldErrors,
    showPassword,
    toggleShowPassword: () => setShowPassword((v) => !v),
    checks,
    strength,
    busy: pending || navigating,
    handleSubmit,
  };
}
