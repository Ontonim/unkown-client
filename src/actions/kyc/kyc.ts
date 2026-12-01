"use server";

import { universalApi, type ApiResult } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import { errors, invalid } from "@/lib/api/errors";
import { kycState } from "@/lib/api/schemas/kyc";
import { checkAddress, checkPersonal, checkPhoto } from "@/lib/kyc/steps";
import type { KycAddress, KycDocumentType, KycPersonal, KycState } from "@/types/kyc";
import type { ActionResult } from "@/types/shared";
import { isSlug } from "@/lib/browse/query";

/**
 * The identity check: API endpoints 19 to 23. Each save answers with the
 * whole KYC state, so the screen knows which step comes next. Every action
 * re-checks its input: server actions are public endpoints.
 */

const DOCUMENT_TYPES: KycDocumentType[] = ["passport", "national_id", "driving_licence"];

/** Plain-English messages for the API's KYC error codes. */
const messages: Record<string, string> = {
  kyc_locked: "Your identity check has been sent, so it can't be changed now.",
  kyc_incomplete: "Finish every step before sending your identity check.",
  file_too_large: "This photo is too large. Take it again, or choose a smaller one.",
  file_type_not_allowed: "Use a JPEG, PNG or HEIC photo.",
};

function toResult(res: ApiResult<KycState>): ActionResult<KycState> {
  if (res.ok) return { ok: true, data: res.data };
  const message = messages[res.error.code];
  return { ok: false, error: message ? { ...res.error, message } : res.error };
}

async function send(endpoint: string, method: "PUT" | "POST", data?: unknown): Promise<ActionResult<KycState>> {
  if (!isApiConfigured()) return { ok: false, error: errors.notConfigured() };
  const res = await universalApi({ endpoint, method, data, timeoutMs: 30_000 });
  return toResult(checked(res, kycState, `${method} ${endpoint}`));
}

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** 19. PUT /kyc/personal */
export async function saveKycPersonal(input: KycPersonal): Promise<ActionResult<KycState>> {
  const fields = checkPersonal(input);
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return send("/kyc/personal", "PUT", {
    fullName: text(input.fullName),
    dateOfBirth: input.dateOfBirth,
    nationality: input.nationality,
  });
}

/** 20. PUT /kyc/address */
export async function saveKycAddress(input: KycAddress): Promise<ActionResult<KycState>> {
  const fields = checkAddress(input);
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return send("/kyc/address", "PUT", {
    line1: text(input.line1),
    line2: text(input.line2) || null,
    city: text(input.city),
    postcode: text(input.postcode).toUpperCase(),
    country: input.country,
  });
}

const fileOf = (form: FormData, name: string) => {
  const value = form.get(name);
  return value instanceof File ? value : null;
};

/** 21. POST /kyc/document: type, front and (except for a passport) back, as multipart. */
export async function uploadKycDocument(form: FormData): Promise<ActionResult<KycState>> {
  const type = form.get("type");
  const fields: Record<string, string> = {};
  if (typeof type !== "string" || !DOCUMENT_TYPES.includes(type as KycDocumentType)) fields.type = "Choose the kind of ID.";

  const front = fileOf(form, "front");
  const back = fileOf(form, "back");
  const frontProblem = checkPhoto(front, "the front of your ID");
  if (frontProblem) fields.front = frontProblem;
  if (type !== "passport") {
    const backProblem = checkPhoto(back, "the back of your ID");
    if (backProblem) fields.back = backProblem;
  }
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };

  const out = new FormData();
  out.append("type", type as string);
  out.append("front", front as File);
  if (type !== "passport") out.append("back", back as File);
  return send("/kyc/document", "POST", out);
}

/** 22. POST /kyc/selfie */
export async function uploadKycSelfie(form: FormData): Promise<ActionResult<KycState>> {
  const selfie = fileOf(form, "selfie");
  const problem = checkPhoto(selfie, "your face");
  if (problem) return { ok: false, error: invalid({ selfie: problem }) };

  const out = new FormData();
  out.append("selfie", selfie as File);
  return send("/kyc/selfie", "POST", out);
}

/**
 * 23. POST /kyc/submit. When the investor started from a product, its slug
 * goes with it, so the approval notification can link straight back (flow F2).
 * A slug that isn't safe is left out, never refused.
 */
export async function submitKyc(returnProductSlug?: string | null): Promise<ActionResult<KycState>> {
  return send("/kyc/submit", "POST", isSlug(returnProductSlug) ? { returnProductSlug } : undefined);
}
