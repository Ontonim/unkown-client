"use client";

import { useState, type FormEvent } from "react";
import { checkCompanyAvailability, submitCompanyApplication } from "@/actions/public/companies";
import { useAvailability } from "@/hooks/shared/useAvailability";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { isEmail, isWebsite } from "@/lib/utils/validation";
import type { CompanyApplicationInput } from "@/types/company";

/** Company application for /companies/apply: POST /companies/applications. */
export function useCompanyApplication() {
  const { run, pending } = useServerAction(submitCompanyApplication);
  return { submit: run, pending };
}

/** The company application form's fields as typed. Values are the API's codes. */
export type CompanyApplyFields = {
  company: string;
  country: string;
  registration: string;
  website: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  sector: string;
  raise: string;
  revenue: string;
  authorised: boolean;
  terms: boolean;
};

type C = CompanyApplicationInput["company"];

const checkEmail = (value: string) => checkCompanyAvailability("email", value);
const checkWebsite = (value: string) => checkCompanyAvailability("website", value);

const EMAIL_FORMAT = "That email address doesn't look right.";
const WEBSITE_FORMAT = "Enter the full website address, starting with https://";

/**
 * The company application form: its fields, whether the email and website are
 * already with us, the checks before sending, and the reference once it is
 * received (which shows the confirmation screen).
 */
export function useCompanyApplyForm(empty: CompanyApplyFields) {
  const [form, setForm] = useState(empty);
  const { submit, pending } = useCompanyApplication();
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  // Fields the person has left: only then is an unfinished value called wrong.
  const [left, setLeft] = useState({ email: false, website: false });
  const leave = (key: keyof typeof left) => setLeft((l) => (l[key] ? l : { ...l, [key]: true }));

  const set = <K extends keyof CompanyApplyFields>(key: K, value: CompanyApplyFields[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    // The server's message was about the old value.
    const field = key === "email" ? "contact.email" : key === "website" ? "company.website" : null;
    if (field) setFieldErrors((e) => (field in e ? Object.fromEntries(Object.entries(e).filter(([k]) => k !== field)) : e));
  };

  const email = form.email.trim();
  const website = form.website.trim();
  const emailState = useAvailability(isEmail(email) ? email.toLowerCase() : null, checkEmail);
  const websiteState = useAvailability(isWebsite(website) ? website : null, checkWebsite);

  const emailProblem = left.email && email && !isEmail(email) ? EMAIL_FORMAT : emailState.status === "taken" ? emailState.message : undefined;
  const websiteProblem =
    left.website && website && !isWebsite(website) ? WEBSITE_FORMAT : websiteState.status === "taken" ? websiteState.message : undefined;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const required = [form.company, form.country, form.registration, form.name, form.role, form.email, form.phone];
    if (required.some((v) => !v.trim())) return setError("Please complete every field that isn't marked optional.");
    if (!isEmail(email)) return setError(EMAIL_FORMAT);
    if (website && !isWebsite(website)) return setError(WEBSITE_FORMAT);
    if (emailState.status === "taken") return setError(emailState.message);
    if (websiteState.status === "taken") return setError(websiteState.message);
    if (!form.authorised || !form.terms) return setError("Please confirm both statements to continue.");

    const res = await submit({
      company: {
        name: form.company,
        country: form.country,
        registrationNumber: form.registration,
        website: form.website || null,
        sector: form.sector as C["sector"],
        annualRevenueBand: form.revenue as C["annualRevenueBand"],
        raiseBand: form.raise as C["raiseBand"],
      },
      contact: { fullName: form.name, jobTitle: form.role, email: form.email, phone: form.phone },
      confirmedAuthorised: form.authorised,
      acceptedTerms: form.terms,
    });
    if (!res.ok) {
      setFieldErrors(res.error.fields ?? {});
      return setError(res.error.message);
    }

    setReference(res.data.reference);
  }

  return {
    form,
    set,
    error,
    reference,
    pending,
    leave,
    emailState,
    websiteState,
    emailError: fieldErrors["contact.email"] ?? emailProblem,
    websiteError: fieldErrors["company.website"] ?? websiteProblem,
    handleSubmit,
  };
}
