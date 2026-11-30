"use client";

import { useSelfieForm } from "@/hooks/kyc/useKycForms";
import { nextAfter, pathFor } from "@/lib/kyc/steps";
import type { KycState } from "@/types/kyc";
import { ButtonLink, FormError, StickyActionBar, SubmitButton } from "@/components/ui";
import { PhotoPicker } from "./PhotoPicker";

export function SelfieForm({ state }: { state: KycState }) {
  const { selfie, setSelfie, error, formError, pending, onSubmit } = useSelfieForm();

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {formError && <FormError>{formError}</FormError>}

      {state.selfie && !selfie && (
        <div className="flex flex-col gap-3 rounded-2xl border border-sand-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-700">Your photo is uploaded. Take a new one only if you want to replace it.</p>
          <ButtonLink href={pathFor(nextAfter(state, "selfie"))} variant="secondary" size="sm">
            Keep it
          </ButtonLink>
        </div>
      )}

      <PhotoPicker
        label="Your face"
        hint="Face the camera in good light. No hat or sunglasses."
        camera="user"
        value={selfie}
        onChange={setSelfie}
        error={error}
      />

      <StickyActionBar>
        <SubmitButton busy={pending} busyLabel="Uploading…">
          Upload and continue
        </SubmitButton>
      </StickyActionBar>
    </form>
  );
}
