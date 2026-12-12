"use client";

import Link from "next/link";
import { AvailabilityHint, CountryPicker, Field, FormError, SubmitButton, TextInput, errorProps, inputClass, Icon, ButtonLink } from "@/components/ui";
import { useCompanyApplyForm, type CompanyApplyFields } from "@/hooks/companies/useCompanyApplication";
import { cn } from "@/lib/utils/cn";

type Option = { value: string; label: string };

// Values are the API's codes; labels are what people see.
const sectors: Option[] = ["agriculture", "education", "energy", "healthcare", "logistics", "manufacturing", "technology", "other"].map(
  (v) => ({ value: v, label: v.charAt(0).toUpperCase() + v.slice(1) }),
);
const raises: Option[] = [
  { value: "250k_1m", label: "$250,000 – $1M" },
  { value: "1m_3m", label: "$1M – $3M" },
  { value: "3m_5m", label: "$3M – $5M" },
  { value: "over_5m", label: "Over $5M" },
];
const revenues: Option[] = [
  { value: "under_1m", label: "Under $1M" },
  { value: "1m_5m", label: "$1M – $5M" },
  { value: "5m_20m", label: "$5M – $20M" },
  { value: "over_20m", label: "Over $20M" },
];

const empty: CompanyApplyFields = {
  company: "",
  country: "",
  registration: "",
  website: "",
  name: "",
  role: "",
  email: "",
  phone: "",
  sector: sectors[0].value,
  raise: raises[0].value,
  revenue: revenues[0].value,
  authorised: false,
  terms: false,
};

/** Company application: the company-side equivalent of investor registration. */
export function CompanyApplyForm() {
  const { form, set, error, reference, pending, leave, emailState, websiteState, emailError, websiteError, handleSubmit } =
    useCompanyApplyForm(empty);

  if (reference !== null) {
    return (
      <div role="status" className="animate-fade-in">
        <span className="flex size-12 items-center justify-center rounded-full bg-green-400 text-navy-950">
          <Icon name="check" className="size-6" strokeWidth={2.4} />
        </span>
        <h1 className="display mt-8 text-4xl text-ink-900 sm:text-5xl">Application received.</h1>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-500">
          An analyst will email <span className="font-medium text-ink-900">{form.email}</span> within two business days
          with an invite to your company account, where you upload your documents.
        </p>
        {reference && (
          <p className="label-mono mt-6 text-ink-500">
            Your reference: <span className="text-ink-900 tabular">{reference}</span>
          </p>
        )}
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <ButtonLink href="/companies#eligibility" arrow>
            See the document list
          </ButtonLink>
          <ButtonLink href="/companies" variant="secondary">
            Back to companies
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="label-mono text-ink-500">Company application</p>
      <h1 className="display mt-4 text-4xl text-ink-900 sm:text-5xl">Apply to raise</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-500">
        Looking to invest instead?{" "}
        <Link href="/register" className="font-medium text-ink-900 underline underline-offset-4">
          Open an investor account
        </Link>
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-10 space-y-8">
        <fieldset className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <legend className="label-mono mb-4 text-ink-500 sm:col-span-2">Your company</legend>
          <Field id="co-name" label="Registered company name">
            <TextInput id="co-name" autoComplete="organization" value={form.company} onChange={(e) => set("company", e.target.value)} />
          </Field>
          <Field id="co-country" label="Country of registration">
            <CountryPicker id="co-country" title="Country of registration" value={form.country} onChange={(v) => set("country", v)} />
          </Field>
          <Field id="co-reg" label="Company registration number">
            <TextInput id="co-reg" value={form.registration} onChange={(e) => set("registration", e.target.value)} />
          </Field>
          <Field
            id="co-web"
            label="Website (optional)"
            error={websiteError}
            hint={!websiteError && websiteState.status !== "idle" && <AvailabilityHint state={websiteState} available="Website can be used" />}
          >
            <TextInput
              id="co-web"
              type="url"
              inputMode="url"
              autoComplete="url"
              placeholder="https://"
              value={form.website}
              onChange={(e) => set("website", e.target.value)}
              onBlur={() => leave("website")}
              {...errorProps("co-web", websiteError)}
            />
          </Field>
          <Select id="co-sector" label="Sector" value={form.sector} options={sectors} onChange={(v) => set("sector", v)} />
          <Select id="co-revenue" label="Annual revenue" value={form.revenue} options={revenues} onChange={(v) => set("revenue", v)} />
          <Select
            id="co-raise"
            label="Amount you want to raise"
            value={form.raise}
            options={raises}
            onChange={(v) => set("raise", v)}
            className="sm:col-span-2"
          />
        </fieldset>

        <fieldset className="grid grid-cols-1 gap-5 border-t border-ink-900/10 pt-8 sm:grid-cols-2">
          <legend className="label-mono mb-4 text-ink-500 sm:col-span-2">About you</legend>
          <Field id="co-person" label="Full name">
            <TextInput id="co-person" autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field id="co-role" label="Job title">
            <TextInput
              id="co-role"
              autoComplete="organization-title"
              placeholder="Founder, CEO or CFO"
              value={form.role}
              onChange={(e) => set("role", e.target.value)}
            />
          </Field>
          <Field
            id="co-email"
            label="Work email"
            error={emailError}
            hint={!emailError && emailState.status !== "idle" && <AvailabilityHint state={emailState} available="Email can be used" />}
          >
            <TextInput
              id="co-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@company.com"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              onBlur={() => leave("email")}
              {...errorProps("co-email", emailError)}
            />
          </Field>
          <Field id="co-phone" label="Phone number">
            <TextInput id="co-phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </Field>
        </fieldset>

        <div className="space-y-4 border-t border-ink-900/10 pt-6 text-sm leading-relaxed text-ink-700">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={form.authorised}
              onChange={(e) => set("authorised", e.target.checked)}
              className="mt-0.5 size-4 shrink-0 rounded accent-navy-900"
            />
            <span>I am a director or authorised officer and can apply on the company&apos;s behalf.</span>
          </label>
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={form.terms}
              onChange={(e) => set("terms", e.target.checked)}
              className="mt-0.5 size-4 shrink-0 rounded accent-navy-900"
            />
            <span>
              I agree to the{" "}
              <Link href="/legal/terms" className="font-medium text-ink-900 underline underline-offset-4">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/legal/privacy" className="font-medium text-ink-900 underline underline-offset-4">
                Privacy policy
              </Link>
              .
            </span>
          </label>
        </div>

        {error && <FormError>{error}</FormError>}

        <SubmitButton busy={pending} busyLabel="Sending your application…">
          Send application
          <Icon name="arrowRight" className="size-4 transition-transform group-hover:translate-x-0.5" />
        </SubmitButton>

        <p className="label-mono flex items-center gap-2 text-ink-400">
          <Icon name="lock" className="size-3.5" />
          Applications are confidential and reviewed only by our analysts
        </p>
      </form>
    </div>
  );
}

function Select({
  id,
  label,
  value,
  options,
  onChange,
  className,
}: {
  id: string;
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <Field id={id} label={label} className={className}>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputClass, "appearance-none pr-10")}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Icon name="chevronDown" className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-ink-500" />
    </Field>
  );
}
