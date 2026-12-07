"use client";

import { usePersonalForm } from "@/hooks/kyc/useKycForms";
import type { KycPersonal } from "@/types/kyc";
import { CountryPicker, Field, FormError, StickyActionBar, SubmitButton, TextInput, errorProps } from "@/components/ui";
import { DateOfBirthField } from "./DateOfBirthField";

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
          autoCapitalize="words"
          enterKeyHint="next"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          {...errorProps("kyc-name", fields.fullName)}
        />
      </Field>

      <DateOfBirthField value={dob} onChange={setDob} error={fields.dateOfBirth} />

      <Field id="kyc-nationality" label="Nationality" error={fields.nationality}>
        <CountryPicker
          id="kyc-nationality"
          title="Your nationality"
          value={nationality}
          onChange={setNationality}
          invalid={!!fields.nationality}
          describedBy={fields.nationality ? "kyc-nationality-error" : undefined}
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
