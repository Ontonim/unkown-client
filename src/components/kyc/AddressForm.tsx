"use client";

import { useAddressForm } from "@/hooks/kyc/useKycForms";
import type { KycAddress } from "@/types/kyc";
import { Field, FormError, StickyActionBar, SubmitButton, TextInput, errorProps } from "@/components/ui";
import { CountrySelect } from "./CountrySelect";


export function AddressForm({ initial }: { initial: KycAddress | null }) {
  const { form, set, fields, formError, pending, onSubmit } = useAddressForm(initial);

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {formError && <FormError>{formError}</FormError>}

      <Field id="kyc-line1" label="Address line 1" error={fields.line1}>
        <TextInput id="kyc-line1" autoComplete="address-line1" value={form.line1} onChange={set("line1")} {...errorProps("kyc-line1", fields.line1)} />
      </Field>
      <Field id="kyc-line2" label="Address line 2 (optional)">
        <TextInput id="kyc-line2" autoComplete="address-line2" value={form.line2} onChange={set("line2")} />
      </Field>
      <Field id="kyc-city" label="Town or city" error={fields.city}>
        <TextInput id="kyc-city" autoComplete="address-level2" value={form.city} onChange={set("city")} {...errorProps("kyc-city", fields.city)} />
      </Field>
      <Field id="kyc-postcode" label="Postcode" error={fields.postcode}>
        <TextInput
          id="kyc-postcode"
          autoComplete="postal-code"
          autoCapitalize="characters"
          value={form.postcode}
          onChange={set("postcode")}
          className="max-w-48"
          {...errorProps("kyc-postcode", fields.postcode)}
        />
      </Field>
      <Field id="kyc-country" label="Country" error={fields.country}>
        <CountrySelect id="kyc-country" autoComplete="country" value={form.country} onChange={set("country")} {...errorProps("kyc-country", fields.country)} />
      </Field>

      <StickyActionBar>
        <SubmitButton busy={pending} busyLabel="Saving…">
          Save and continue
        </SubmitButton>
      </StickyActionBar>
    </form>
  );
}
