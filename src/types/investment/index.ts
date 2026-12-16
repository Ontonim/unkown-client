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
  /**
   * A funding round investment: its slot (High risk) and its percent. A High
   * risk slot's percent is `null` until the slot ends; it was fixed when the
   * investment was made.
   */
  round: {
    slotHours: number | null;
    returnPercent: number | null;
    resultAt: string;
    /** Why the round made a profit or a loss, in the company's words. Shown once paid out. */
    reason: string | null;
  } | null;
};

/** GET /investments/{id}/progress: a round investment's steps, from investing to payout. No amounts. */
export type InvestmentStep = { key: string; label: string; at: string | null; state: "done" | "now" | "next" };

/** Estimate basis: real results from the last 90 days, or the company's forecast when there are fewer than 30 days of data. */
export type EstimateBasis = "history_90d" | "company_forecast" | "range";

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

/** The body of POST /investments for a funding round: no lock, a slot for High risk, never auto-renewed. */
export type NewRoundInvestment = {
  productSlug: string;
  plan: Plan;
  slotHours: number | null;
  amountCents: number;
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
