import type { Investment, Plan } from "@/types/investment";

/**
 * Browse shapes (products, companies, Home), as written in
 * docs/backend-docs/01-shared-objects.md and 04-browse.md.
 * Money is integer minor units; times are ISO 8601 in UTC.
 */

export type CampaignStatus = "scheduled" | "live" | "fully_funded" | "closed" | "completed";
export type EstimateBasis = "history_90d" | "company_forecast";
export type ProductSort = "ending_soon" | "highest_estimate" | "most_funded" | "newest";
export type UnitValueRange = "1D" | "7D" | "1M" | "6M" | "ALL";
export type SalesRange = "30D" | "6M" | "12M";

/** A paged list (contract rule 7). */
export type Page<T> = { data: T[]; nextCursor: string | null };

export type ProductSummary = {
  slug: string;
  name: string;
  imageUrl: string | null;
  category: string;
  company: { slug: string; name: string; logoUrl: string | null; countries: string[] };
  plans: Plan[];
  estimate: { minPercent: number; maxPercent: number; basis: EstimateBasis } | null;
  unitsSold30d: number;
  campaign: {
    status: CampaignStatus;
    currency: string;
    targetCapCents: number;
    poolCents: number;
    investorCount: number;
    startsAt: string;
    endsAt: string;
  };
  watched: boolean;
};

export type DocumentRef = { id: string; title: string; type: string; sizeBytes: number };

export type ProductDetail = ProductSummary & {
  description: string;
  metrics: {
    currency: string;
    unitsSold30d: number | null;
    revenue30dCents: number | null;
    stockInMarket: number | null;
    marginPercent: number | null;
    priceCents: number | null;
  };
  investorSharePercent: number;
  limits: { minInvestmentCents: number; maxInvestmentCents: number; spaceLeftCents: number };
  risks: string[];
  documents: DocumentRef[];
  dataUpdatedAt: string;
  live: boolean;
};

export type Facets = {
  categories: Array<{ id: string; label: string; count: number }>;
  countries: Array<{ code: string; count: number }>;
};

export type ProductList = Page<ProductSummary> & { facets: Facets };

export type ProductQuery = {
  q?: string;
  category?: string;
  country?: string;
  plan?: Plan;
  sort?: ProductSort;
  cursor?: string;
};

export type Candle = { t: string; o: number; h: number; l: number; c: number };
export type UnitValueSeries = { range: UnitValueRange; interval: "1h" | "1d"; candles: Candle[]; updatedAt: string };

export type SalesPoint = {
  period: string;
  unitsSold: number;
  revenueCents: number;
  profitCents: number;
  paidToInvestorsCents: number;
};
export type SalesSeries = { range: SalesRange; currency: string; interval: "1d" | "1mo"; points: SalesPoint[] };

export type ProductUpdate = { id: string; title: string; body: string; postedAt: string };

export type Question = {
  id: string;
  body: string;
  askedBy: string;
  askedAt: string;
  answer: { body: string; answeredAt: string } | null;
};

export type CompanyDetail = {
  slug: string;
  name: string;
  logoUrl: string | null;
  verified: boolean;
  category: string;
  countries: string[];
  foundedYear: number | null;
  employees: number | null;
  about: string;
  salesChannels: string[];
  currency: string;
  valuationCents: number | null;
  dailyRevenueCents: number | null;
  paidToInvestorsCents: number;
  investorCount: number;
  revenue12m: Array<{ month: string; revenueCents: number }>;
  liveCampaigns: ProductSummary[];
  trackRecord: Array<{
    productName: string;
    round: number;
    raisedCents: number;
    estimatedPercent: number;
    actualPercent: number;
    closedAt: string;
  }>;
  documents: DocumentRef[];
  following: boolean;
};

export type HomeFeed = { returningSoon: Investment[]; suggested: ProductSummary[] };

export type DocumentLink = { url: string; expiresAt: string };
