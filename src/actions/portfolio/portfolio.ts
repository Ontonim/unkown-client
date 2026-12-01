"use server";

import type { ApiResult } from "@/actions/universal-api";
import { invalid } from "@/lib/api/errors";
import { getInvestments } from "@/lib/api/portfolio-data";
import { isInvestmentFilter } from "@/lib/portfolio/portfolio";
import type { Page } from "@/types/browse";
import type { Investment, InvestmentFilter } from "@/types/investment";
import type { ActionResult } from "@/types/shared";

/**
 * Portfolio reads after the screen has loaded (docs/backend-docs/07-portfolio.md).
 * Each action re-checks its input, because server actions are public endpoints.
 */

const toAction = <T>(res: ApiResult<T>): ActionResult<T> => (res.ok ? { ok: true, data: res.data } : { ok: false, error: res.error });

const isCursor = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 500;

/** 48. The next page of a Portfolio tab. */
export async function loadInvestments(status: InvestmentFilter, cursor: string): Promise<ActionResult<Page<Investment>>> {
  if (!isInvestmentFilter(status)) return { ok: false, error: invalid({ status: "Choose what to show." }) };
  if (!isCursor(cursor)) return { ok: false, error: invalid({ cursor: "Missing page." }) };
  return toAction(await getInvestments(status, cursor));
}
