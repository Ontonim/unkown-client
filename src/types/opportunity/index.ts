/**
 * Opportunity shapes from the API, as written in the "Unisonex — API specification for the backend"
 * doc. Money is integer cents, dates are ISO 8601 strings in UTC.
 */

export type ApiRisk = "moderate" | "elevated" | "high";
export type ApiSector =
  | "agriculture"
  | "education"
  | "energy"
  | "healthcare"
  | "logistics"
  | "manufacturing"
  | "technology"
  | "other";
export type ApiInstrument =
  | "revenue_share_note"
  | "equity"
  | "asset_backed_note"
  | "project_bond"
  | "convertible_note"
  | "profit_share";

export type OpportunitySummary = {
  slug: string;
  name: string;
  initials: string;
  logoUrl: string | null;
  sector: ApiSector;
  city: string;
  country: string;
  summary: string;
  instrument: ApiInstrument;
  projectedReturn: { minPercent: number; maxPercent: number };
  termMonths: number;
  minInvestmentCents: number;
  targetRaiseCents: number;
  raisedCents: number;
  investorCount: number;
  risk: ApiRisk;
  status: "open" | "funded" | "closed";
  opensAt: string;
  closesAt: string;
};

export type OpportunityDetail = OpportunitySummary & {
  founded: number;
  employees: number;
  overview: string;
  highlights: string[];
  risks: string[];
  useOfFunds: { label: string; percent: number }[];
  financials: { label: string; value: string }[];
  quarterlyRevenue: { period: string; revenueCents: number; audited: boolean }[];
  diligence: { stage: string; result: "passed" | "pending" | "failed"; completedAt: string | null }[];
  documents: { id: string; title: string; type: string; sizeBytes: number; locked: boolean }[];
};

export type OpportunityList = {
  summary: { openCount: number; targetTotalCents: number; raisedTotalCents: number; investorCount: number };
  data: OpportunitySummary[];
  nextCursor: string | null;
};

export type DocumentLink = { url: string; expiresAt: string };

/* ----------------------------------------------------------------------------
 * The shape the components render (converted from the API in lib/api/mappers)
 * ------------------------------------------------------------------------- */

export type Risk = "Moderate" | "Elevated" | "High";

export type Deal = {
  slug: string;
  name: string;
  initials: string;
  sector: string;
  location: string;
  founded: number;
  employees: number;
  summary: string;
  overview: string;
  instrument: string;
  targetRaise: number;
  raised: number;
  investors: number;
  minInvestment: number;
  projectedReturn: string;
  term: string;
  daysLeft: number;
  /** Real closing time (ISO) when the listing comes from the API; sample listings only have daysLeft. */
  closesAt?: string;
  risk: Risk;
  highlights: string[];
  risks: string[];
  useOfFunds: { label: string; percent: number }[];
  financials: { label: string; value: string }[];
};
