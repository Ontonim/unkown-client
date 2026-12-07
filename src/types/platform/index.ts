/**
 * Platform stats and settings from the API, as written in the "Unisonex — API specification for the backend"
 * doc. Money is integer cents, dates are ISO 8601 strings in UTC.
 */

export type StatsResponse = {
  asOf: string;
  raisedTotalCents: number;
  companiesFunded: number;
  verifiedInvestors: number;
  countries: number;
  medianDaysOpen: number;
  diligence: {
    periodMonths: number;
    funnel: { stage: string; title: string; count: number; duration: string }[];
    declineReasons: { reason: string; percent: number }[];
  };
};

export type PlatformResponse = {
  feePercentOfProfit: number;
  currency: string;
  legalName: string;
  regulator: string;
  licenceNumber: string;
  escrowBank: string;
  auditor: string;
  supportEmail: string;
  supportHours: string;
};
