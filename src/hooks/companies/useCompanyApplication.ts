"use client";

import { useState, type FormEvent } from "react";
import { checkCompanyAvailability, submitCompanyApplication } from "@/actions/public/companies";
import { useAvailability, type AvailabilityState } from "@/hooks/shared/useAvailability";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { findCountry } from "@/lib/utils/countries";
import { toCountryPhone } from "@/lib/utils/phone";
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
  /** The phone's country code; empty follows the company's country (Bangladesh until one is chosen). */
  phoneCountry: string;
  phone: string;
  sector: string;
  raise: string;
  revenue: string;
  authorised: boolean;
  terms: boolean;
};

/** The input each field's error belongs to, in the order they appear on the form. */
export const companyFieldIds = {
  company: "co-name",
  country: "co-country",
  registration: "co-reg",
  website: "co-web",
  name: "co-person",
  role: "co-role",
  email: "co-email",
  phone: "co-phone",
  authorised: "co-authorised",
  terms: "co-terms",
} as const;

export type CompanyField = keyof typeof companyFieldIds;
type Errors = Partial<Record<CompanyField, string>>;
type Left = { website: boolean; email: boolean; phone: boolean };

/** The API names its fields by where they sit in the request; the form by what they are. */
const apiFields: Record<string, CompanyField> = {
  "company.name": "company",
  "company.country": "country",
  "company.registrationNumber": "registration",
  "company.website": "website",
  "contact.fullName": "name",
  "contact.jobTitle": "role",
  "contact.email": "email",
  "contact.phone": "phone",
  acceptedTerms: "terms",
};

type C = CompanyApplicationInput["company"];

const checkEmail = (value: string) => checkCompanyAvailability("email", value);
const checkWebsite = (value: string) => checkCompanyAvailability("website", value);

const EMAIL_FORMAT = "That email address doesn't look right.";
const WEBSITE_FORMAT = "Enter the full website address, starting with https://";
const phoneFormat = (country: string) => {
  const name = findCountry(country)?.name;
  return name ? `Enter a ${name} phone number, or pick the right country code.` : "Enter a phone number.";
};

/**
 * Every problem the form should show. An empty field is only called out once
 * a send has been tried; a value being typed, once its field has been left.
 */
function findProblems(
  f: CompanyApplyFields,
  {
    submitted,
    left,
    phoneCountry,
    emailState,
    websiteState,
  }: { submitted: boolean; left: Left; phoneCountry: string; emailState: AvailabilityState; websiteState: AvailabilityState },
): Errors {
  const out: Errors = {};
  const email = f.email.trim();
  const website = f.website.trim();

  if (submitted) {
    if (!f.company.trim()) out.company = "Enter the registered company name.";
    if (!f.country) out.country = "Choose the country of registration.";
    if (!f.registration.trim()) out.registration = "Enter the company registration number.";
    if (!f.name.trim()) out.name = "Enter your full name.";
    if (!f.role.trim()) out.role = "Enter your job title.";
    if (!f.authorised) out.authorised = "Tick this to confirm you can apply for the company.";
    if (!f.terms) out.terms = "You need to agree to these to apply.";
  }

  if (website && !isWebsite(website)) {
    if (left.website || submitted) out.website = WEBSITE_FORMAT;
  } else if (websiteState.status === "taken") {
    out.website = websiteState.message;
  }

  if (!email) {
    if (submitted) out.email = "Enter your work email.";
  } else if (!isEmail(email)) {
    if (left.email || submitted) out.email = EMAIL_FORMAT;
  } else if (emailState.status === "taken") {
    out.email = emailState.message;
  }

  if (!f.phone.trim()) {
    if (submitted) out.phone = "Enter a phone number.";
  } else if (!toCountryPhone(phoneCountry, f.phone) && (left.phone || submitted)) {
    out.phone = phoneFormat(phoneCountry);
  }

  return out;
}

/**
 * The company application form: its fields, whether the email and website are
 * already with us, an error under every field that needs one, and the
 * reference once it is received (which shows the confirmation screen). After
 * a send, every problem shows at once and the first field with one takes focus.
 */
export function useCompanyApplyForm(empty: CompanyApplyFields) {
  const [form, setForm] = useState(empty);
  const { submit, pending } = useCompanyApplication();
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const [left, setLeft] = useState<Left>({ website: false, email: false, phone: false });
  const leave = (key: keyof Left) => setLeft((l) => (l[key] ? l : { ...l, [key]: true }));

  const set = <K extends keyof CompanyApplyFields>(key: K, value: CompanyApplyFields[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    // The server's message was about the old value.
    const field = (key === "phoneCountry" ? "phone" : key) as CompanyField;
    setFieldErrors((e) => {
      if (!(field in e)) return e;
      const next = { ...e };
      delete next[field];
      return next;
    });
  };

  const email = form.email.trim();
  const website = form.website.trim();
  const emailState = useAvailability(isEmail(email) ? email.toLowerCase() : null, checkEmail);
  const websiteState = useAvailability(isWebsite(website) ? website : null, checkWebsite);
  const phoneCountry = form.phoneCountry || form.country || "BD";
  const phone = toCountryPhone(phoneCountry, form.phone);

  const context = { left, phoneCountry, emailState, websiteState };
  // The API's answer for a field wins until that field is edited.
  const errors: Errors = { ...findProblems(form, { ...context, submitted }), ...fieldErrors };

  const focusFirst = (found: Errors) => {
    const first = (Object.keys(companyFieldIds) as CompanyField[]).find((k) => found[k]);
    // After React has drawn the messages, so the field is read out with its error.
    if (first) requestAnimationFrame(() => document.getElementById(companyFieldIds[first])?.focus());
  };

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitted(true);

    const now: Errors = { ...findProblems(form, { ...context, submitted: true }), ...fieldErrors };
    if (Object.keys(now).length) return focusFirst(now);

    const res = await submit({
      company: {
        name: form.company,
        country: form.country,
        registrationNumber: form.registration,
        website: website || null,
        sector: form.sector as C["sector"],
        annualRevenueBand: form.revenue as C["annualRevenueBand"],
        raiseBand: form.raise as C["raiseBand"],
      },
      contact: { fullName: form.name, jobTitle: form.role, email: form.email, phone: phone! },
      confirmedAuthorised: form.authorised,
      acceptedTerms: form.terms,
    });
    if (!res.ok) {
      const fields: Errors = {};
      for (const [k, v] of Object.entries(res.error.fields ?? {})) if (apiFields[k]) fields[apiFields[k]] = v;
      setFieldErrors(fields);
      // A message that belongs to a field is shown under it; only the rest goes in the box.
      if (Object.keys(fields).length) return focusFirst(fields);
      return setError(res.error.message);
    }

    setReference(res.data.reference);
  }

  return {
    form,
    set,
    error,
    errors,
    reference,
    pending,
    leave,
    emailState,
    websiteState,
    phoneCountry,
    handleSubmit,
  };
}
