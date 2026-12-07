"use client";

import { useAddressForm } from "@/hooks/kyc/useKycForms";
import type { KycAddress } from "@/types/kyc";
import { CountryPicker, Field, FormError, StickyActionBar, SubmitButton, TextInput, errorProps } from "@/components/ui";

/** Step 2: where they live now. Country first, already set to their nationality, then the address lines. */
export function AddressForm({ initial, defaultCountry }: { initial: KycAddress | null; defaultCountry?: string }) {
  const { form, set, setField, fields, formError, pending, onSubmit } = useAddressForm(initial, defaultCountry);

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {formError && <FormError>{formError}</FormError>}

      <Field id="kyc-country" label="Country" error={fields.country}>
        <CountryPicker
          id="kyc-country"
          title="Country you live in"
          value={form.country}
          onChange={(code) => setField("country", code)}
          invalid={!!fields.country}
          describedBy={fields.country ? "kyc-country-error" : undefined}
        />
      </Field>
      <Field id="kyc-line1" label="Address line 1" hint="House or flat number and street" error={fields.line1}>
        <TextInput id="kyc-line1" autoComplete="address-line1" value={form.line1} onChange={set("line1")} {...errorProps("kyc-line1", fields.line1)} />
      </Field>
      <Field id="kyc-line2" label="Address line 2 (optional)">
        <TextInput id="kyc-line2" autoComplete="address-line2" value={form.line2} onChange={set("line2")} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-[1fr_12rem]">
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
          {...errorProps("kyc-postcode", fields.postcode)}
        />
      </Field>
      </div>

      <StickyActionBar>
        <SubmitButton busy={pending} busyLabel="Saving…">
          Save and continue
        </SubmitButton>
      </StickyActionBar>
    </form>
  );
}
