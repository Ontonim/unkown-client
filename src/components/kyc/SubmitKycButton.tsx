"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSubmitKyc } from "@/hooks/kyc/useKyc";
import { IDENTITY_PATH } from "@/lib/kyc/steps";
import { FormError, SubmitButton } from "@/components/ui";

/** Sends the identity check for review, then shows its status. */
export function SubmitKycButton() {
  const router = useRouter();
  const { submit, pending } = useSubmitKyc();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        const res = await submit();
        if (!res.ok) return setError(res.error.message);
        router.push(IDENTITY_PATH);
        router.refresh();
      }}
      className="flex flex-col gap-3"
    >
      {error && <FormError>{error}</FormError>}
      <SubmitButton busy={pending} busyLabel="Sending…">
        Send for checking
      </SubmitButton>
    </form>
  );
}
