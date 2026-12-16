"use client";

import { useCallback, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useSaveKycAddress, useSaveKycPersonal, useSubmitKyc, useUploadKycDocument, useUploadKycSelfie } from "@/hooks/kyc/useKyc";
import { forgetKycProduct, readKycProduct } from "@/lib/account/account";
import type { DateParts } from "@/lib/kyc/dob";
import { IDENTITY_PATH, checkAddress, checkPersonal, checkPhoto, nextAfter, pathFor } from "@/lib/kyc/steps";
import type { KycAddress, KycDocumentType, KycPersonal, KycState, KycStep } from "@/types/kyc";

/**
 * State for the identity check's step screens (flow F2): each form's fields,
 * its checks, saving, and moving on. The components only render.
 */

/**
 * After a step saves: on to the next unsaved step, or to review when all are
 * saved. The step screens are rendered per request, so the push alone loads
 * the fresh state; a refresh on top would render the page twice.
 */
export function useGoToNextStep(step: KycStep) {
  const router = useRouter();
  return useCallback((state: KycState) => router.push(pathFor(nextAfter(state, step))), [router, step]);
}

const pad = (v: string) => v.trim().padStart(2, "0");

/** Day, month and year as three boxes: quicker on a phone keypad than scrolling a calendar back decades. */
function splitDate(iso: string | undefined): DateParts {
  const [year = "", month = "", day = ""] = iso?.split("-") ?? [];
  return { day, month, year };
}

/** Step 1: full name, date of birth (three boxes) and nationality. */
export function usePersonalForm(initial: KycPersonal | null) {
  const { save, pending } = useSaveKycPersonal();
  const next = useGoToNextStep("personal");
  const [fullName, setFullName] = useState(initial?.fullName ?? "");
  const [dob, setDob] = useState(splitDate(initial?.dateOfBirth));
  const [nationality, setNationality] = useState(initial?.nationality ?? "");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const input: KycPersonal = {
      fullName,
      dateOfBirth: `${dob.year.trim()}-${pad(dob.month)}-${pad(dob.day)}`,
      nationality,
    };
    const problems = checkPersonal(input);
    setFields(problems);
    setFormError(null);
    if (Object.keys(problems).length) return;

    const res = await save(input);
    if (res.ok) return next(res.data);
    setFields(res.error.fields ?? {});
    setFormError(res.error.fields ? null : res.error.message);
  }

  return { fullName, setFullName, dob, setDob, nationality, setNationality, fields, formError, pending, onSubmit };
}

type AddressFields = { line1: string; line2: string; city: string; postcode: string; country: string };

/** Step 2: home address. The country starts as their nationality, the usual answer. */
export function useAddressForm(initial: KycAddress | null, defaultCountry = "") {
  const { save, pending } = useSaveKycAddress();
  const next = useGoToNextStep("address");
  const [form, setForm] = useState<AddressFields>({
    line1: initial?.line1 ?? "",
    line2: initial?.line2 ?? "",
    city: initial?.city ?? "",
    postcode: initial?.postcode ?? "",
    country: initial?.country ?? defaultCountry,
  });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const setField = (key: keyof AddressFields, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const set = (key: keyof AddressFields) => (e: { target: { value: string } }) => setField(key, e.target.value);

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

  return { form, set, setField, fields, formError, pending, onSubmit };
}

/** Step 3: the kind of ID and photos of it, taken with the camera (the back too, except for a passport). */
export function useDocumentForm(state: KycState) {
  const { upload, pending } = useUploadKycDocument();
  const next = useGoToNextStep("document");
  const saved = state.document;
  const [type, setType] = useState<KycDocumentType>(saved?.type ?? "passport");
  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const needsBack = type !== "passport";

  /** A different kind of ID needs new photos. */
  function chooseType(next: KycDocumentType) {
    if (next === type) return;
    setType(next);
    setFront(null);
    setBack(null);
    setFields({});
  }

  /** A photo from the camera: "front" or "back". */
  function setPhoto(id: string, file: File) {
    if (id === "front") setFront(file);
    else if (id === "back") setBack(file);
    setFields((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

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

  return { saved, type, chooseType, front, back, setPhoto, needsBack, fields, formError, pending, onSubmit };
}

/** Step 4: a photo of the investor's face. */
export function useSelfieForm() {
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

  return {
    selfie,
    setSelfie: (file: File) => {
      setSelfie(file);
      setError(undefined);
    },
    error,
    formError,
    pending,
    onSubmit,
  };
}

/** Review: sends the whole identity check, then back to its status screen. */
export function useSubmitKycForm() {
  const router = useRouter();
  const { submit, pending } = useSubmitKyc();
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    // The product they wanted, if they came from one: the approval links back to it (flow F2).
    const res = await submit(readKycProduct());
    if (!res.ok) return setError(res.error.message);
    forgetKycProduct();
    router.push(IDENTITY_PATH);
    router.refresh();
  }

  return { error, pending, onSubmit };
}
