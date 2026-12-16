"use client";

import { useSelfieForm } from "@/hooks/kyc/useKycForms";
import { nextAfter, pathFor } from "@/lib/kyc/steps";
import type { KycState } from "@/types/kyc";
import { ButtonLink, FormError, Icon, StickyActionBar, SubmitButton } from "@/components/ui";
import { CameraCapture, type Shot } from "./CameraCapture";
import { PhotoTips } from "./PhotoTips";

const SHOTS: Shot[] = [{ id: "selfie", label: "Photo of your face", tip: "Fit your face inside the oval and look at the camera" }];

/** Step 4: a photo of the investor's face, taken now with the front camera. There is no file upload. */
export function SelfieForm({ state }: { state: KycState }) {
  const { selfie, setSelfie, error, formError, pending, onSubmit } = useSelfieForm();

  return (
    <form onSubmit={onSubmit} noValidate className="group/kycform space-y-7">
      {formError && <FormError>{formError}</FormError>}

      {state.selfie && !selfie && (
        <div className="flex flex-col gap-3 rounded-3xl border border-green-200 bg-green-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-sm text-ink-700">
            <Icon name="check" className="mt-0.5 size-4 shrink-0 text-success-700" />
            Your photo is saved. Take a new one only to replace it.
          </p>
          <ButtonLink href={pathFor(nextAfter(state, "selfie"))} variant="secondary" size="sm">
            Keep it
          </ButtonLink>
        </div>
      )}

      <div>
        <PhotoTips
          tips={[
            ["sparkle", "Face the light, nothing bright behind you"],
            ["user", "No hat, sunglasses or mask"],
            ["eye", "Look straight at the camera. Glasses are fine without glare"],
          ]}
        />
        <div className="mt-4">
          <CameraCapture
            label="Photo of your face"
            shots={SHOTS}
            photos={{ selfie }}
            onPhoto={(_, file) => setSelfie(file)}
            facing="user"
            guide="face"
            errors={{ selfie: error }}
          />
        </div>
      </div>

      {/* Shown once every photo is taken: until then "Open the camera" is the one main button. */}
      <div className="group-has-[[data-camera=open]]/kycform:hidden group-has-[[data-photos=missing]]/kycform:hidden">
        <StickyActionBar>
          <SubmitButton busy={pending} busyLabel="Saving photo…">
            Save and continue
          </SubmitButton>
        </StickyActionBar>
      </div>
    </form>
  );
}
