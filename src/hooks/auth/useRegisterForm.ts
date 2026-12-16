"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { checkInvestorAvailability } from "@/actions/auth/register";
import { useRegisterInvestor } from "@/hooks/auth/useRegisterInvestor";
import { useAvailability, type AvailabilityState } from "@/hooks/shared/useAvailability";
import { findCountry } from "@/lib/utils/countries";
import { toCountryMobile } from "@/lib/utils/phone";
import { isUsername, passwordRules } from "@/lib/utils/validation";

const checkUsername = (value: string) => checkInvestorAvailability("username", value);
const checkMobile = (value: string) => checkInvestorAvailability("mobile", value);

/** The country the code button starts on: most investors sign up from Bangladesh. */
export const DEFAULT_MOBILE_COUNTRY = "BD";

const mobileFormat = (country: string) => {
  const name = findCountry(country)?.name;
  return name ? `Enter a ${name} mobile number, or pick the right country code.` : "Enter a mobile number.";
};

/** The input each field's error belongs to, in the order they appear on the form. */
export const registerFieldIds = {
  username: "reg-username",
  mobile: "reg-mobile",
  password: "reg-password",
  confirmPassword: "reg-confirm",
  eligible: "reg-eligible",
  terms: "reg-terms",
} as const;

export type RegisterField = keyof typeof registerFieldIds;
type Errors = Partial<Record<RegisterField, string>>;
type Values = { username: string; mobileCountry: string; mobile: string; password: string; confirmPassword: string; eligible: boolean; terms: boolean };
type Left = { username: boolean; mobile: boolean; password: boolean; confirmPassword: boolean };

/** "8+ characters", "a letter" and "a number", joined the way a sentence would. */
const listMissing = (labels: string[]) =>
  labels.length < 2 ? labels.join("") : `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;

/**
 * Every problem the form should show. A value still being typed is only called
 * wrong once its field has been left or the form sent; once sent, every empty
 * or unfinished field says so.
 */
function findProblems(
  v: Values,
  { submitted, left, usernameState, mobileState }: { submitted: boolean; left: Left; usernameState: AvailabilityState; mobileState: AvailabilityState },
): Errors {
  const out: Errors = {};
  const username = v.username.trim();
  const mobile = toCountryMobile(v.mobileCountry, v.mobile);
  const checks = passwordRules(v.password);

  if (!username) {
    if (submitted) out.username = "Choose a username.";
  } else if (/[^A-Za-z0-9_.]/.test(username)) {
    out.username = "Use only letters, numbers, dots or underscores.";
  } else if (username.length < 3) {
    if (left.username || submitted) out.username = "Use at least 3 characters.";
  } else if (username.length > 30) {
    out.username = "Use 30 characters or fewer.";
  } else if (usernameState.status === "taken") {
    out.username = usernameState.message;
  }

  if (!v.mobile.trim()) {
    if (submitted) out.mobile = "Enter your mobile number.";
  } else if (!mobile) {
    if (left.mobile || submitted || v.mobile.replace(/\D/g, "").length > 15) out.mobile = mobileFormat(v.mobileCountry);
  } else if (mobileState.status === "taken") {
    out.mobile = mobileState.message;
  }

  const missing = checks.filter((c) => !c.ok).map((c) => c.label.toLowerCase());
  if (!v.password) {
    if (submitted) out.password = "Create a password.";
  } else if (missing.length && (left.password || submitted)) {
    out.password = `Your password still needs ${listMissing(missing)}.`;
  }

  if (!v.confirmPassword) {
    if (submitted) out.confirmPassword = "Type your password again.";
  } else if (v.confirmPassword !== v.password && (left.confirmPassword || submitted)) {
    out.confirmPassword = "The two passwords don't match.";
  }

  if (submitted && !v.eligible) out.eligible = "Tick this to show you understand the risk.";
  if (submitted && !v.terms) out.terms = "You need to agree to these to open an account.";

  return out;
}

/**
 * The investor registration form: its fields, whether the username and mobile
 * number are still free, the password rules as they are met, an error under
 * every field that needs one, and the move to /register/verify once the code
 * is on its way. After a send, every problem shows at once and the first field
 * with one takes focus.
 */
export function useRegisterForm() {
  const router = useRouter();
  const { register, pending } = useRegisterInvestor();
  const [navigating, startNavigation] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState<Values>({
    username: "",
    mobileCountry: DEFAULT_MOBILE_COUNTRY,
    mobile: "",
    password: "",
    confirmPassword: "",
    eligible: false,
    terms: false,
  });

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    // A new country code changes the number, so the API's word on it no longer holds.
    const field = key === "mobileCountry" ? "mobile" : key;
    setFieldErrors((e) => {
      if (!(field in e)) return e;
      const next = { ...e };
      delete next[field as RegisterField];
      return next;
    });
  };

  const [left, setLeft] = useState<Left>({ username: false, mobile: false, password: false, confirmPassword: false });
  const leave = (key: keyof Left) => setLeft((l) => (l[key] ? l : { ...l, [key]: true }));

  const username = form.username.trim();
  const mobile = toCountryMobile(form.mobileCountry, form.mobile);
  const usernameState = useAvailability(isUsername(username) ? username.toLowerCase() : null, checkUsername);
  const mobileState = useAvailability(mobile, checkMobile);

  const checks = passwordRules(form.password);
  const strength = checks.filter((c) => c.ok).length;
  const passwordsMatch = form.confirmPassword !== "" && form.password === form.confirmPassword;

  // The API's answer for a field wins until that field is edited.
  const context = { left, usernameState, mobileState };
  const errors: Errors = { ...findProblems(form, { ...context, submitted }), ...fieldErrors };

  const focusFirst = (found: Errors) => {
    const first = (Object.keys(registerFieldIds) as RegisterField[]).find((k) => found[k]);
    // After React has drawn the messages, so the field is read out with its error.
    if (first) requestAnimationFrame(() => document.getElementById(registerFieldIds[first])?.focus());
  };

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitted(true);

    const now: Errors = { ...findProblems(form, { ...context, submitted: true }), ...fieldErrors };
    if (Object.keys(now).length) return focusFirst(now);

    const res = await register({
      username,
      mobile: mobile!,
      password: form.password,
      confirmPassword: form.confirmPassword,
      acceptedRiskWarning: form.eligible,
      acceptedTerms: form.terms,
    });
    if (!res.ok) {
      const fields = (res.error.fields ?? {}) as Errors;
      setFieldErrors(fields);
      // A message that belongs to a field is shown under it; only the rest goes in the box.
      if (Object.keys(fields).length) return focusFirst(fields);
      return setError(res.error.message);
    }

    // The hook saved the pending registration; the verify page reads it back.
    startNavigation(() => router.push("/register/verify"));
  }

  return {
    form,
    set,
    error,
    errors,
    fieldErrors,
    leave,
    usernameState,
    mobileState,
    showPassword,
    toggleShowPassword: () => setShowPassword((v) => !v),
    checks,
    strength,
    passwordsMatch,
    busy: pending || navigating,
    handleSubmit,
  };
}
