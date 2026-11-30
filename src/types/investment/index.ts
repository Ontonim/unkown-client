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
