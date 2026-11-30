"use client";

import { useSubmitKycForm } from "@/hooks/kyc/useKycForms";
import { FormError, SubmitButton } from "@/components/ui";

/** Sends the identity check for review, then shows its status. */
export function SubmitKycButton() {
  const { error, pending, onSubmit } = useSubmitKycForm();

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-col gap-3"
    >
      {error && <FormError>{error}</FormError>}
      <SubmitButton busy={pending} busyLabel="Sending…">
        Send for checking
      </SubmitButton>
    </form>
  );
}
