import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { read } from "@/lib/api/browse-data";
import { investment, investmentEvents, investmentPage, investmentSteps, portfolioSummary } from "@/lib/api/schemas/investment";
import type { Page } from "@/types/browse";
import type { Investment, InvestmentEvent, InvestmentFilter, InvestmentStep, PortfolioSummary } from "@/types/investment";

/**
 * Step 6 reads (docs/backend-docs/07-portfolio.md). Server-only: the Portfolio
 * pages call these, and the portfolio server actions reuse them. Every answer
 * is checked against its decoder; there is no sample data.
 */

const enc = encodeURIComponent;

/** The query for GET /investments: a tab and a page cursor. */
export function investmentsPath(status: InvestmentFilter, cursor?: string): string {
  const params = new URLSearchParams({ status });
  if (cursor) params.set("cursor", cursor);
  return `/investments?${params.toString()}`;
}

/** 47. GET /portfolio/summary */
export const getPortfolioSummary = cache(
  (): Promise<ApiResult<PortfolioSummary>> => read("/portfolio/summary", portfolioSummary),
);

/** 48. GET /investments?status= */
export const getInvestments = cache(
  (status: InvestmentFilter, cursor?: string): Promise<ApiResult<Page<Investment>>> => read(investmentsPath(status, cursor), investmentPage),
);

/** 49. GET /investments/{id} */
export const getInvestment = cache((id: string): Promise<ApiResult<Investment>> => read(`/investments/${enc(id)}`, investment));

/** A round investment's steps, invested to payout (GET /investments/{id}/progress). */
export const getInvestmentProgress = cache(
  (id: string): Promise<ApiResult<InvestmentStep[]>> => read(`/investments/${enc(id)}/progress`, investmentSteps),
);

/** 50. GET /investments/{id}/events */
export const getInvestmentEvents = cache(
  (id: string): Promise<ApiResult<InvestmentEvent[]>> => read(`/investments/${enc(id)}/events`, investmentEvents),
);
