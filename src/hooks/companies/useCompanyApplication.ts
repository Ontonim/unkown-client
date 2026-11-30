"use client";

import { useState, type FormEvent } from "react";
import { submitCompanyApplication } from "@/actions/public/companies";
import { useServerAction } from "@/hooks/shared/useServerAction";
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

/**
 * The company application form: its fields, the checks before sending, and
 * the reference once it is received (which shows the confirmation screen).
 */
export function useCompanyApplyForm(empty: CompanyApplyFields) {
  const [form, setForm] = useState(empty);
  const { submit, pending } = useCompanyApplication();
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);

  const set = <K extends keyof CompanyApplyFields>(key: K, value: CompanyApplyFields[K]) => setForm((f) => ({ ...f, [key]: value }));

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const required = [form.company, form.country, form.registration, form.name, form.role, form.email, form.phone];
    if (required.some((v) => !v.trim())) return setError("Please complete every field that isn't marked optional.");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError("That email address doesn't look right.");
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
    if (!res.ok) return setError(res.error.message);

    setReference(res.data.reference);
  }

  return { form, set, error, reference, pending, handleSubmit };
}
