"use client";

import { useState, type FormEvent } from "react";
import { useSaveKycAddress } from "@/hooks/kyc/useKyc";
import { checkAddress } from "@/lib/kyc/steps";
import type { KycAddress } from "@/types/kyc";
import { Field, FormError, StickyActionBar, SubmitButton, TextInput, errorProps } from "@/components/ui";
import { CountrySelect } from "./CountrySelect";
import { useGoToNextStep } from "./useGoToNextStep";

type Form = { line1: string; line2: string; city: string; postcode: string; country: string };

export function AddressForm({ initial }: { initial: KycAddress | null }) {
  const { save, pending } = useSaveKycAddress();
  const next = useGoToNextStep("address");
  const [form, setForm] = useState<Form>({
    line1: initial?.line1 ?? "",
    line2: initial?.line2 ?? "",
    city: initial?.city ?? "",
    postcode: initial?.postcode ?? "",
    country: initial?.country ?? "",
  });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const set = (key: keyof Form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const input: KycAddress = { ...form, line2: form.line2.trim() || null };
    const problems = checkAddress(input);
    setFields(problems);
    setFormError(null);
    if (Object.keys(problems).length) return;

    const res = await save(input);
    if (res.ok) return next(res.data);
    setFields(res.error.fields ?? {});
    setFormError(res.error.fields ? null : res.error.message);
  }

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
