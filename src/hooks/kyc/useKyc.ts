"use client";

import {
  saveKycAddress,
  saveKycPersonal,
  submitKyc,
  uploadKycDocument,
  uploadKycSelfie,
} from "@/actions/kyc/kyc";
import { useServerAction } from "@/hooks/shared/useServerAction";

/**
 * The identity check's API calls (endpoints 19 to 23). Each answers with the
 * whole KYC state, which the step screens use to decide where to go next.
 */

export function useSaveKycPersonal() {
  const { run, pending } = useServerAction(saveKycPersonal);
  return { save: run, pending };
}

export function useSaveKycAddress() {
  const { run, pending } = useServerAction(saveKycAddress);
  return { save: run, pending };
}

export function useUploadKycDocument() {
  const { run, pending } = useServerAction(uploadKycDocument);
  return { upload: run, pending };
}

export function useUploadKycSelfie() {
  const { run, pending } = useServerAction(uploadKycSelfie);
  return { upload: run, pending };
}

export function useSubmitKyc() {
  const { run, pending } = useServerAction(submitKyc);
  return { submit: run, pending };
}
