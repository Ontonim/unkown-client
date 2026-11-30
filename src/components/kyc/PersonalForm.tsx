"use client";

import { usePersonalForm } from "@/hooks/kyc/useKycForms";
import type { KycPersonal } from "@/types/kyc";
import { Field, FormError, StickyActionBar, SubmitButton, TextInput, errorProps } from "@/components/ui";
import { CountrySelect } from "./CountrySelect";

export function PersonalForm({ initial }: { initial: KycPersonal | null }) {
  const { fullName, setFullName, dob, setDob, nationality, setNationality, fields, formError, pending, onSubmit } =
    usePersonalForm(initial);

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {formError && <FormError>{formError}</FormError>}

      <Field id="kyc-name" label="Full name" hint="As it appears on your ID." error={fields.fullName}>
        <TextInput
          id="kyc-name"
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          {...errorProps("kyc-name", fields.fullName)}
        />
      </Field>

      <fieldset>
        <legend className="text-[13px] font-medium text-ink-900">Date of birth</legend>
        <p id="kyc-dob-hint" className="mt-1 text-xs text-ink-500">
          For example, 21 4 1990
        </p>
        <div className="mt-2 grid grid-cols-[1fr_1fr_1.6fr] gap-3">
          {(
            [
              ["day", "Day", "bday-day", 2],
              ["month", "Month", "bday-month", 2],
              ["year", "Year", "bday-year", 4],
            ] as const
          ).map(([key, label, autoComplete, maxLength]) => (
            <div key={key}>
              <label htmlFor={`kyc-dob-${key}`} className="text-xs text-ink-500">
                {label}
              </label>
              <TextInput
                id={`kyc-dob-${key}`}
                inputMode="numeric"
                autoComplete={autoComplete}
                maxLength={maxLength}
                value={dob[key]}
                onChange={(e) => setDob((d) => ({ ...d, [key]: e.target.value.replace(/\D/g, "") }))}
                className="mt-1 tabular"
                aria-describedby={fields.dateOfBirth ? "kyc-dob-error" : "kyc-dob-hint"}
                aria-invalid={fields.dateOfBirth ? true : undefined}
              />
            </div>
          ))}
        </div>
        {fields.dateOfBirth && (
          <p id="kyc-dob-error" className="mt-2 text-[13px] font-medium text-danger-700">
            {fields.dateOfBirth}
          </p>
        )}
      </fieldset>

      <Field id="kyc-nationality" label="Nationality" error={fields.nationality}>
        <CountrySelect
          id="kyc-nationality"
          value={nationality}
          onChange={(e) => setNationality(e.target.value)}
          {...errorProps("kyc-nationality", fields.nationality)}
        />
      </Field>

      <StickyActionBar>
        <SubmitButton busy={pending} busyLabel="Saving…">
          Save and continue
        </SubmitButton>
      </StickyActionBar>
    </form>
  );
}
