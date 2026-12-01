/** Investment shapes, as written in docs/backend-docs/01-shared-objects.md. */

export type Plan = "high_risk" | "low_risk";
export type InvestmentStatus = "active" | "calculating" | "paid_out" | "cancelled";

export type Investment = {
  id: string;
  product: { slug: string; name: string; imageUrl: string | null; companyName: string };
  plan: Plan;
  /** 1 for High risk (24 hours), 7 or 15 for Low risk. */
  lockDays: number;
  currency: string;
  amountCents: number;
  status: InvestmentStatus;
  autoRenew: boolean;
  createdAt: string;
  maturesAt: string;
  cancellableUntil: string;
  startUnitValue: number;
  currentUnitValue: number;
  currentValueCents: number;
  result: {
    payoutCents: number;
    /** Negative for a loss. */
    profitCents: number;
    transactionFeeCents: number;
    endUnitValue: number;
    paidOutAt: string;
  } | null;
  renewedFromId: string | null;
  renewedToId: string | null;
};

/** Estimate basis: real results from the last 90 days, or the company's forecast when there are fewer than 30 days of data. */
export type EstimateBasis = "history_90d" | "company_forecast";

/** GET /products/{slug}/estimate (docs/backend-docs/06-invest.md, endpoint 28). Every amount is after fees. */
export type InvestEstimate = {
  currency: string;
  amountCents: number;
  /** When the money would come back if invested now. */
  returnsAt: string;
  goodCents: number;
  expectedCents: number;
  /** For Low risk, never below amountCents. */
  poorCents: number;
  basis: EstimateBasis;
};

/** The body of POST /investments (endpoint 44). */
export type NewInvestment = {
  productSlug: string;
  plan: Plan;
  lockDays: number;
  amountCents: number;
  autoRenew: boolean;
  acceptedRisk: true;
};

/** GET /portfolio/summary (docs/backend-docs/07-portfolio.md, endpoint 47). */
export type PortfolioSummary = {
  currency: string;
  /** Money in investments that are still running (active or calculating). */
  investedNowCents: number;
  /** What those investments are worth at today's unit value. */
  currentValueCents: number;
  /** Profit minus losses and fees over every investment that has paid out. Negative for an overall loss. */
  allTimeProfitCents: number;
};

/** The Portfolio tabs, as sent in `GET /investments?status=`. */
export type InvestmentFilter = "active" | "completed" | "cancelled";

export type InvestmentEventType = "invested" | "started" | "calculating" | "paid_out" | "renewed" | "cancelled";

/** One step on the investment page's timeline (endpoint 50). */
export type InvestmentEvent = { type: InvestmentEventType; at: string };
