import type { Page } from "@/types/browse";
import type { InvestEstimate, Investment, InvestmentEvent, InvestmentStep, PortfolioSummary } from "@/types/investment";
import {
  array,
  boolean,
  either,
  formatFailure,
  integer,
  isoDateTime,
  map,
  nullable,
  number,
  object,
  oneOf,
  string,
  withDefault,
  type DecodeFailure,
  type Decoder,
} from "@/lib/api/decode";

/** In lists, one broken item is dropped and logged; the rest still show. */
const dropped = (what: string) => (f: DecodeFailure) => console.error(`[api contract] dropped ${what}: ${formatFailure(f)}`);
const listOf = <T>(item: Decoder<T>, what: string) => array(item, { skipInvalid: true, onSkip: dropped(what) });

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
  // A classic investment, or an API from before funding rounds, has none.
  round: withDefault(
    nullable(object({ slotHours: nullable(integer), returnPercent: nullable(number), resultAt: isoDateTime, reason: withDefault(nullable(string), null) })),
    null,
  ),
});

/**
 * Decoder for the invest estimate (docs/backend-docs/06-invest.md, endpoint 28). An unknown basis
 * reads as "company_forecast", the more careful label.
 */
export const investEstimate: Decoder<InvestEstimate> = object({
  currency: string,
  amountCents: integer,
  returnsAt: isoDateTime,
  goodCents: integer,
  expectedCents: integer,
  poorCents: integer,
  basis: oneOf(["history_90d", "company_forecast", "range"], "company_forecast"),
});

/** 47. GET /portfolio/summary */
export const portfolioSummary: Decoder<PortfolioSummary> = object({
  currency: string,
  investedNowCents: integer,
  currentValueCents: integer,
  allTimeProfitCents: integer,
});

/** 48. GET /investments?status=: a page of investments. */
export const investmentPage: Decoder<Page<Investment>> = object({
  data: listOf(investment, "investment"),
  nextCursor: nullable(string),
});

/** One timeline step. A type the app doesn't know yet is dropped, never guessed. */
const investmentEvent: Decoder<InvestmentEvent> = object({
  type: oneOf(["invested", "started", "calculating", "paid_out", "renewed", "cancelled"]),
  at: isoDateTime,
});

const eventList = listOf(investmentEvent, "investment event");

/** 50. GET /investments/{id}/events: a bare list, or `{ data: [...] }`. */
export const investmentEvents: Decoder<InvestmentEvent[]> = either(
  eventList,
  map(object({ data: eventList }), ({ data }) => data),
);

const investmentStep: Decoder<InvestmentStep> = object({
  key: string,
  label: string,
  at: withDefault(nullable(isoDateTime), null),
  state: oneOf(["done", "now", "next"], "next"),
});

/** GET /investments/{id}/progress: `{ steps: [...] }`. */
export const investmentSteps: Decoder<InvestmentStep[]> = map(object({ steps: listOf(investmentStep, "investment step") }), ({ steps }) => steps);
