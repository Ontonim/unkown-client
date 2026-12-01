"use client";

import { loadInvestments } from "@/actions/portfolio/portfolio";
import { useServerAction } from "@/hooks/shared/useServerAction";

/** The Portfolio screens' API calls (docs/backend-docs/07-portfolio.md). Auto-renew is in hooks/invest. */

export function useInvestments() {
  const { run, pending } = useServerAction(loadInvestments);
  return { load: run, pending };
}
