"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { checkInvestorAvailability } from "@/actions/auth/register";
import { useRegisterInvestor } from "@/hooks/auth/useRegisterInvestor";
import { useAvailability } from "@/hooks/shared/useAvailability";
import { isUsername, passwordRules, toBdMobile } from "@/lib/utils/validation";

const checkUsername = (value: string) => checkInvestorAvailability("username", value);
const checkMobile = (value: string) => checkInvestorAvailability("mobile", value);

const MOBILE_FORMAT = "Enter a Bangladesh mobile number, e.g. 01712 345678.";

/**
 * The investor registration form: its fields, whether the username and mobile
 * number are still free, the password rules as they are met, the checks before
 * sending, and the move to /register/verify once the code is on its way.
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
  // Fields the person has left: only then is an unfinished value called wrong.
  const [left, setLeft] = useState({ username: false, mobile: false });
  const leave = (key: keyof typeof left) => setLeft((l) => (l[key] ? l : { ...l, [key]: true }));

  const username = form.username.trim();
  const mobile = toBdMobile(form.mobile);
  const usernameState = useAvailability(isUsername(username) ? username.toLowerCase() : null, checkUsername);
  const mobileState = useAvailability(mobile, checkMobile);

  const usernameProblem = !username
    ? undefined
    : /[^A-Za-z0-9_.]/.test(username)
      ? "Use only letters, numbers, dots or underscores."
      : left.username && username.length < 3
        ? "Use at least 3 characters."
        : usernameState.status === "taken"
          ? usernameState.message
          : undefined;
  const mobileProblem = !form.mobile.trim()
    ? undefined
    : !mobile && (left.mobile || form.mobile.replace(/\D/g, "").length >= 11)
      ? MOBILE_FORMAT
      : mobileState.status === "taken"
        ? mobileState.message
        : undefined;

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
    if (!toBdMobile(form.mobile)) return setError(MOBILE_FORMAT);
    if (usernameState.status === "taken") return setError(usernameState.message);
    if (mobileState.status === "taken") return setError(mobileState.message);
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
    leave,
    usernameState,
    mobileState,
    usernameError: fieldErrors.username ?? usernameProblem,
    mobileError: fieldErrors.mobile ?? mobileProblem,
    showPassword,
    toggleShowPassword: () => setShowPassword((v) => !v),
    checks,
    strength,
    busy: pending || navigating,
    handleSubmit,
  };
}
