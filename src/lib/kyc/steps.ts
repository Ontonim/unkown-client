import { isCalendarDate } from "@/lib/api/decode";
import { isCountryCode, isFilled } from "@/lib/utils/validation";
import type { KycAddress, KycPersonal, KycState, KycStep } from "@/types/kyc";

/**
 * The identity check, step by step (flow F2 in docs/investor-app-plan.md).
 * Pure functions: which step comes next, what the investor may still change,
 * and the checks each step runs in the browser and again on the server.
 */

export const IDENTITY_PATH = "/app/account/identity";
export const REVIEW_PATH = `${IDENTITY_PATH}/review`;

export const kycSteps: Array<{ step: KycStep; title: string; why: string }> = [
  { step: "personal", title: "Your details", why: "We check these against your ID." },
  { step: "address", title: "Your address", why: "Where you live now. We may ask for proof later." },
  { step: "document", title: "Your ID", why: "A passport, national ID card or driving licence." },
  { step: "selfie", title: "A photo of you", why: "So we know the ID is yours." },
];

export const stepPath = (step: KycStep) => `${IDENTITY_PATH}/${step}`;
export const stepNumber = (step: KycStep) => kycSteps.findIndex((s) => s.step === step) + 1;
export const stepInfo = (step: KycStep) => kycSteps[stepNumber(step) - 1];

export const isStepDone = (state: KycState, step: KycStep) => state[step] !== null;

/** The investor can change their answers before submitting, and after a rejection. */
export const canEdit = (state: KycState) => state.status === "not_started" || state.status === "rejected";

/** The first step still to do, or "review" when every step is saved. A rejection sends them to its step first. */
export function firstOpenStep(state: KycState): KycStep | "review" {
  if (state.status === "rejected" && state.rejection) return state.rejection.redoStep;
  return kycSteps.find((s) => !isStepDone(state, s.step))?.step ?? "review";
}

/** Where to go after saving a step: the next unsaved step after it, then any earlier one, then review. */
export function nextAfter(state: KycState, step: KycStep): KycStep | "review" {
  const from = stepNumber(step);
  const later = kycSteps.slice(from).find((s) => !isStepDone(state, s.step));
  const earlier = kycSteps.slice(0, from - 1).find((s) => !isStepDone(state, s.step));
  return (later ?? earlier)?.step ?? "review";
}

export const pathFor = (target: KycStep | "review") => (target === "review" ? REVIEW_PATH : stepPath(target));

/** A check sent more than a day ago and still pending: the screen says it's taking longer than usual. */
export const isTakingLong = (state: KycState, now = Date.now()) =>
  state.status === "pending" && state.submittedAt !== null && now - Date.parse(state.submittedAt) > 86_400_000;

export const readyToSubmit = (state: KycState) => canEdit(state) && kycSteps.every((s) => isStepDone(state, s.step));

/* ----------------------------------------------------------------------------
 * Checks. Each returns per-field messages, empty when everything is fine.
 * ------------------------------------------------------------------------- */

export const MIN_AGE = 18;

/** Whole years between a "YYYY-MM-DD" birth date and today. */
export function ageOn(dateOfBirth: string, today: Date): number {
  const [y, m, d] = dateOfBirth.split("-").map(Number);
  let age = today.getUTCFullYear() - y;
  const beforeBirthday = today.getUTCMonth() + 1 < m || (today.getUTCMonth() + 1 === m && today.getUTCDate() < d);
  if (beforeBirthday) age -= 1;
  return age;
}

export function checkPersonal(input: Partial<KycPersonal> | null | undefined, today = new Date()) {
  const fields: Record<string, string> = {};
  if (!isFilled(input?.fullName)) fields.fullName = "Enter your full name as it appears on your ID.";
  if (!isCalendarDate(input?.dateOfBirth)) fields.dateOfBirth = "Enter your date of birth, for example 21 4 1990.";
  else if (ageOn(input.dateOfBirth, today) < MIN_AGE) fields.dateOfBirth = `You must be ${MIN_AGE} or over to invest.`;
  else if (ageOn(input.dateOfBirth, today) > 120) fields.dateOfBirth = "Check the year of your date of birth.";
  if (!isCountryCode(input?.nationality)) fields.nationality = "Choose your nationality.";
  return fields;
}

export function checkAddress(input: Partial<KycAddress> | null | undefined) {
  const fields: Record<string, string> = {};
  if (!isFilled(input?.line1)) fields.line1 = "Enter the first line of your address.";
  if (!isFilled(input?.city)) fields.city = "Enter your town or city.";
  if (!isFilled(input?.postcode)) fields.postcode = "Enter your postcode.";
  if (!isCountryCode(input?.country)) fields.country = "Choose your country.";
  return fields;
}

/** Photos are made smaller in the browser before upload; this is the most one may be after that. */
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

/** A problem with a photo, or null when it can be sent. */
export function checkPhoto(file: { size: number; type: string } | null | undefined, what: string): string | null {
  if (!file || file.size === 0) return `Add a photo of ${what}.`;
  if (!PHOTO_TYPES.includes(file.type)) return "Use a JPEG, PNG or HEIC photo.";
  if (file.size > MAX_PHOTO_BYTES) return "This photo is too large. Take it again, or choose a smaller one.";
  return null;
}
