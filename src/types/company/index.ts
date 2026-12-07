import type { ApiSector } from "@/types/opportunity";

/**
 * Company application shapes, as written in the "Unisonex — API specification for the backend"
 * doc. Money is integer cents, dates are ISO 8601 strings in UTC.
 */

export type CompanyApplicationInput = {
  company: {
    name: string;
    country: string;
    registrationNumber: string;
    website: string | null;
    sector: ApiSector;
    annualRevenueBand: "under_1m" | "1m_5m" | "5m_20m" | "over_20m";
    raiseBand: "250k_1m" | "1m_3m" | "3m_5m" | "over_5m";
  };
  contact: { fullName: string; jobTitle: string; email: string; phone: string };
  confirmedAuthorised: boolean;
  acceptedTerms: boolean;
  captchaToken?: string;
};

export type CompanyApplicationResponse = { applicationId: string; reference: string; status: "received" };
