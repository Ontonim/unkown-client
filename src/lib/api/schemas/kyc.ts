import type { KycState } from "@/types/kyc";
import { isoDate, isoDateTime, nullable, object, oneOf, string, type Decoder } from "@/lib/api/decode";

/**
 * Decoder for GET /kyc and every KYC save (endpoints 18 to 23).
 *
 * An unknown status reads as "pending", so nothing unlocks by mistake. An
 * unknown redo step reads as "document", the step most often redone.
 */

export const KYC_STEPS = ["personal", "address", "document", "selfie"] as const;
export const KYC_DOCUMENT_TYPES = ["passport", "national_id", "driving_licence"] as const;

export const kycState: Decoder<KycState> = object({
  status: oneOf(["not_started", "pending", "approved", "rejected"], "pending"),
  rejection: nullable(object({ reason: string, redoStep: oneOf(KYC_STEPS, "document") })),
  personal: nullable(object({ fullName: string, dateOfBirth: isoDate, nationality: string })),
  address: nullable(
    object({ line1: string, line2: nullable(string), city: string, postcode: string, country: string }),
  ),
  document: nullable(object({ type: oneOf(KYC_DOCUMENT_TYPES), uploadedAt: isoDateTime })),
  selfie: nullable(object({ uploadedAt: isoDateTime })),
  submittedAt: nullable(isoDateTime),
  reviewedAt: nullable(isoDateTime),
});
