import type { Investment } from "@/types/investment";
import { boolean, integer, isoDateTime, nullable, number, object, oneOf, string, type Decoder } from "@/lib/api/decode";

/**
 * Decoder for the Investment object (docs/backend-docs/01-shared-objects.md). An unknown status
 * reads as "calculating": the money shows as still working, never as paid.
 */
export const investment: Decoder<Investment> = object({
  id: string,
  product: object({ slug: string, name: string, imageUrl: nullable(string), companyName: string }),
  plan: oneOf(["high_risk", "low_risk"]),
  lockDays: integer,
  currency: string,
  amountCents: integer,
  status: oneOf(["active", "calculating", "paid_out", "cancelled"], "calculating"),
  autoRenew: boolean,
  createdAt: isoDateTime,
  maturesAt: isoDateTime,
  cancellableUntil: isoDateTime,
  startUnitValue: number,
  currentUnitValue: number,
  currentValueCents: integer,
  result: nullable(
    object({
      payoutCents: integer,
      profitCents: integer,
      transactionFeeCents: integer,
      endUnitValue: number,
      paidOutAt: isoDateTime,
    }),
  ),
  renewedFromId: nullable(string),
  renewedToId: nullable(string),
});
