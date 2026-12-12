"use client";

import { cancelInvestment, loadEstimate, setAutoRenew, startInvestment, startRoundInvestment } from "@/actions/invest/invest";
import { useServerAction } from "@/hooks/shared/useServerAction";

/** The invest screens' API calls (docs/backend-docs/06-invest.md, endpoints 28 and 44 to 46). */

export function useEstimate() {
  const { run, pending } = useServerAction(loadEstimate);
  return { estimate: run, pending };
}

export function useStartInvestment() {
  const { run, pending } = useServerAction(startInvestment);
  return { invest: run, pending };
}

export function useStartRoundInvestment() {
  const { run, pending } = useServerAction(startRoundInvestment);
  return { invest: run, pending };
}

export function useCancelInvestment() {
  const { run, pending } = useServerAction(cancelInvestment);
  return { cancel: run, pending };
}

export function useAutoRenew() {
  const { run, pending } = useServerAction(setAutoRenew);
  return { setAutoRenew: run, pending };
}
