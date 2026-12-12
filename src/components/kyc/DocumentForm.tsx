"use client";

import { useDocumentForm } from "@/hooks/kyc/useKycForms";
import { nextAfter, pathFor } from "@/lib/kyc/steps";
import type { KycDocumentType, KycState } from "@/types/kyc";
import { ButtonLink, ChoiceCard, FormError, Icon, StickyActionBar, SubmitButton, type IconName } from "@/components/ui";
import { CameraCapture, type Shot } from "./CameraCapture";
import { PhotoTips } from "./PhotoTips";

const types: Array<{ id: KycDocumentType; label: string; inSentence: string; note: string; icon: IconName }> = [
  { id: "passport", label: "Passport", inSentence: "passport", note: "1 photo: the page with your photo", icon: "globe" },
  { id: "national_id", label: "National ID card", inSentence: "national ID card", note: "2 photos: front and back", icon: "user" },
  { id: "driving_licence", label: "Driving licence", inSentence: "driving licence", note: "2 photos: front and back", icon: "document" },
];

const TIP = "Fit the whole card inside the frame";

function shotsFor(type: KycDocumentType): Shot[] {
  if (type === "passport") return [{ id: "front", label: "Passport photo page", tip: "Fit the open page inside the frame" }];
  return [
    { id: "front", label: "Front of your ID", tip: TIP },
    { id: "back", label: "Back of your ID", tip: "Now turn it over. " + TIP },
  ];
}

/**
 * Step 3: which ID, then photos of it with the camera. There is no file
 * upload: the photos are taken now, so they are of the card in hand.
 */
export function DocumentForm({ state }: { state: KycState }) {
  const { saved, type, chooseType, front, back, setPhoto, fields, formError, pending, onSubmit } = useDocumentForm(state);
  const shots = shotsFor(type);

  return (
    <form onSubmit={onSubmit} noValidate className="group/kycform space-y-7">
      {formError && <FormError>{formError}</FormError>}

      {saved && !front && (
        <div className="flex flex-col gap-3 rounded-3xl border border-green-200 bg-green-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-sm text-ink-700">
            <Icon name="check" className="mt-0.5 size-4 shrink-0 text-success-700" />
            Your {types.find((t) => t.id === saved.type)?.inSentence} is saved. Take new photos only to replace it.
          </p>
          <ButtonLink href={pathFor(nextAfter(state, "document"))} variant="secondary" size="sm">
            Keep it
          </ButtonLink>
        </div>
      )}

      <fieldset>
        <legend className="text-[15px] font-semibold text-ink-900">Which ID will you use?</legend>
        <div className="mt-3 grid gap-2">
          {types.map((t) => (
            <ChoiceCard
              key={t.id}
              name="kyc-doc-type"
              checked={type === t.id}
              onChange={() => chooseType(t.id)}
              leading={
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
                  <Icon name={t.icon} className="size-5" />
                </span>
              }
              title={t.label}
            >
              <span className="mt-0.5 block text-[13px] text-ink-500 sm:text-xs">{t.note}</span>
            </ChoiceCard>
          ))}
        </div>
      </fieldset>

      <div>
        <h2 className="text-[15px] font-semibold text-ink-900">Take the photos</h2>
        <PhotoTips
          tips={[
            ["sparkle", "Good light, flat on a dark surface"],
            ["layers", "All four corners inside the frame"],
            ["eyeOff", "No glare or fingers over the writing"],
          ]}
        />
        <div className="mt-4">
        <CameraCapture
          key={type}
          label="Photos of your ID"
          shots={shots}
          photos={{ front, back }}
          onPhoto={setPhoto}
          facing="environment"
          guide="card"
          errors={{ front: fields.front, back: fields.back }}
        />
        </div>
      </div>

      {/* Shown once every photo is taken: until then "Open the camera" is the one main button. */}
      <div className="group-has-[[data-camera=open]]/kycform:hidden group-has-[[data-photos=missing]]/kycform:hidden">
        <StickyActionBar>
          <SubmitButton busy={pending} busyLabel="Saving photos…">
            Save and continue
          </SubmitButton>
        </StickyActionBar>
      </div>
    </form>
  );
}
