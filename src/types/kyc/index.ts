/**
 * Identity check (KYC) shapes, as written in docs/backend-docs/03-identity-check.md
 * (endpoints 18 to 23). Dates of birth are plain dates ("1990-04-21"); every
 * other time is ISO 8601 in UTC.
 */

export type KycStatus = "not_started" | "pending" | "approved" | "rejected";
export type KycStep = "personal" | "address" | "document" | "selfie";
export type KycDocumentType = "passport" | "national_id" | "driving_licence";

export type KycPersonal = { fullName: string; dateOfBirth: string; nationality: string };
export type KycAddress = { line1: string; line2: string | null; city: string; postcode: string; country: string };

/** GET /kyc, and the answer to every KYC save: where the investor is in the check. */
export type KycState = {
  status: KycStatus;
  rejection: { reason: string; redoStep: KycStep } | null;
  personal: KycPersonal | null;
  address: KycAddress | null;
  document: { type: KycDocumentType; uploadedAt: string } | null;
  selfie: { uploadedAt: string } | null;
  submittedAt: string | null;
  reviewedAt: string | null;
};
