import type { EstimateBasis, Investment, Plan } from "@/types/investment";

/**
 * Browse shapes (products, companies, Home), as written in
 * docs/backend-docs/01-shared-objects.md and 04-browse.md.
 * Money is integer minor units; times are ISO 8601 in UTC.
 */

export type CampaignStatus = "scheduled" | "live" | "fully_funded" | "closed" | "completed";
export type { EstimateBasis };
export type ProductSort = "ending_soon" | "highest_estimate" | "most_funded" | "newest";
export type UnitValueRange = "1D" | "7D" | "1M" | "6M" | "ALL";
export type SalesRange = "30D" | "6M" | "12M";

/** A paged list (contract rule 7). */
export type Page<T> = { data: T[]; nextCursor: string | null };

/**
 * A funding round (01, "Funding round"): one project with set dates and one
 * plan. Low risk pays a fixed percent on the payout day; High risk pays each
 * slot's result when it ends, a result investors only learn then.
 */
export type RoundInfo = {
  model: "round";
  plan: Plan;
  /** The company's own money in the project, shown next to the target. */
  ownContributionCents: number | null;
  /** Low risk only: the range the return falls in. The exact percent stays hidden until payout. */
  returnRange: { minPercent: number; maxPercent: number } | null;
  /** High risk only: the slot lengths, in hours. */
  slotHours: number[];
  /** High risk only: each slot's estimate, as a multiple of the money (0x to 4x; 1x = money back). */
  slots: RoundSlotRange[];
  workEndsAt: string | null;
  payoutAt: string | null;
  releasedAt: string | null;
};

/** A High risk slot's estimate: $100 at 0.5x to 1.5x comes back as $50 to $150. */
export type RoundSlotRange = { slotHours: number; minX: number; maxX: number };

export type ProductSummary = {
  slug: string;
  name: string;
  /** The cover image (the first of `images`). */
  imageUrl: string | null;
  /** Up to 6 images, the cover first. */
  images: string[];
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
  /** Set when the product is a funding round; `null` for the classic model. */
  funding: RoundInfo | null;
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

/** What Unisonex checked about a company; each shows as a tick on its page. */
export type TrustCheck = "registration" | "tax" | "address" | "owner_identity" | "bank_account" | "financials" | "site_visit";

export type SocialNetwork = "linkedin" | "facebook" | "instagram" | "youtube" | "x";

/** The company's trust profile: legal identity, where to reach it, who runs it. The tax number is never sent. */
export type CompanyTrust = {
  legalName: string | null;
  tagline: string | null;
  legalStructure: string | null;
  registrationNumber: string | null;
  tradeLicenseNumber: string | null;
  website: string | null;
  address: { line: string | null; city: string | null; postalCode: string | null; country: string | null };
  contactEmail: string | null;
  contactPhone: string | null;
  socialLinks: Partial<Record<SocialNetwork, string>>;
  leaders: Array<{ name: string; role: string; linkedinUrl: string | null }>;
  certifications: string[];
  annualRevenueCents: number | null;
  auditor: string | null;
  bankName: string | null;
  trustChecks: TrustCheck[];
};

export type CompanyDetail = CompanyTrust & {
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
  /** Funding rounds that are finished: every investor was paid. `actualPercent` is null for High risk (each slot had its own). */
  pastRounds: Array<{ productName: string; plan: Plan; raisedCents: number; actualPercent: number | null; closedAt: string }>;
  documents: DocumentRef[];
  following: boolean;
};

export type HomeFeed = { returningSoon: Investment[]; suggested: ProductSummary[] };

export type DocumentLink = { url: string; expiresAt: string };
