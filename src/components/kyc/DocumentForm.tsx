"use client";

import { useState, type FormEvent } from "react";
import { useUploadKycDocument } from "@/hooks/kyc/useKyc";
import { checkPhoto, nextAfter, pathFor } from "@/lib/kyc/steps";
import type { KycDocumentType, KycState } from "@/types/kyc";
import { ButtonLink, FormError, StickyActionBar, SubmitButton } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { PhotoPicker } from "./PhotoPicker";
import { useGoToNextStep } from "./useGoToNextStep";

const types: Array<{ id: KycDocumentType; label: string; inSentence: string; note: string }> = [
  { id: "passport", label: "Passport", inSentence: "passport", note: "Photo page only" },
  { id: "national_id", label: "National ID card", inSentence: "national ID card", note: "Front and back" },
  { id: "driving_licence", label: "Driving licence", inSentence: "driving licence", note: "Front and back" },
];

export function DocumentForm({ state }: { state: KycState }) {
  const { upload, pending } = useUploadKycDocument();
  const next = useGoToNextStep("document");
  const saved = state.document;
  const [type, setType] = useState<KycDocumentType>(saved?.type ?? "passport");
  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const needsBack = type !== "passport";

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const problems: Record<string, string> = {};
    const frontProblem = checkPhoto(front, "the front of your ID");
    if (frontProblem) problems.front = frontProblem;
    if (needsBack) {
      const backProblem = checkPhoto(back, "the back of your ID");
      if (backProblem) problems.back = backProblem;
    }
    setFields(problems);
    setFormError(null);
    if (Object.keys(problems).length) return;

    const form = new FormData();
    form.append("type", type);
    form.append("front", front as File);
    if (needsBack) form.append("back", back as File);

    const res = await upload(form);
    if (res.ok) return next(res.data);
    setFields(res.error.fields ?? {});
    setFormError(res.error.fields ? null : res.error.message);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {formError && <FormError>{formError}</FormError>}

      {saved && !front && (
        <div className="flex flex-col gap-3 rounded-2xl border border-sand-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-700">
            Your {types.find((t) => t.id === saved.type)?.inSentence} is uploaded. Add new photos only if you
            want to replace it.
          </p>
          <ButtonLink href={pathFor(nextAfter(state, "document"))} variant="secondary" size="sm">
            Keep it
          </ButtonLink>
        </div>
      )}

      <fieldset>
        <legend className="text-[13px] font-medium text-ink-900">Kind of ID</legend>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {types.map((t) => (
            <label
              key={t.id}
              className={cn(
                "flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 has-[:focus-visible]:shadow-[0_0_0_4px_rgb(200_241_105/0.45)]",
                type === t.id ? "border-pine-900" : "border-ink-900/15 hover:border-ink-900/35",
              )}
            >
              <input
                type="radio"
                name="kyc-doc-type"
                value={t.id}
                checked={type === t.id}
                onChange={() => {
                  setType(t.id);
                  if (t.id === "passport") setBack(null);
                }}
                className="size-4 accent-pine-900"
              />
              <span>
                <span className="block text-sm font-medium text-ink-900">{t.label}</span>
                <span className="block text-xs text-ink-500">{t.note}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <PhotoPicker
        label={needsBack ? "Front of your ID" : "Photo page of your passport"}
        hint="Lay it flat in good light. All four corners in the picture, no glare."
        camera="environment"
        value={front}
        onChange={setFront}
        error={fields.front}
      />
      {needsBack && (
        <PhotoPicker label="Back of your ID" camera="environment" value={back} onChange={setBack} error={fields.back} />
      )}

      <StickyActionBar>
        <SubmitButton busy={pending} busyLabel="Uploading…">
          Upload and continue
        </SubmitButton>
      </StickyActionBar>
    </form>
  );
}
