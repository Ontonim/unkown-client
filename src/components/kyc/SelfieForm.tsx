"use client";

import { useState, type FormEvent } from "react";
import { useUploadKycSelfie } from "@/hooks/kyc/useKyc";
import { checkPhoto, nextAfter, pathFor } from "@/lib/kyc/steps";
import type { KycState } from "@/types/kyc";
import { ButtonLink, FormError, StickyActionBar, SubmitButton } from "@/components/ui";
import { PhotoPicker } from "./PhotoPicker";
import { useGoToNextStep } from "./useGoToNextStep";

export function SelfieForm({ state }: { state: KycState }) {
  const { upload, pending } = useUploadKycSelfie();
  const next = useGoToNextStep("selfie");
  const [selfie, setSelfie] = useState<File | null>(null);
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const problem = checkPhoto(selfie, "your face");
    setError(problem ?? undefined);
    setFormError(null);
    if (problem) return;

    const form = new FormData();
    form.append("selfie", selfie as File);
    const res = await upload(form);
    if (res.ok) return next(res.data);
    setError(res.error.fields?.selfie);
    setFormError(res.error.fields ? null : res.error.message);
  }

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
