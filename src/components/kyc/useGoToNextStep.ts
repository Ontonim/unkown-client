"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { nextAfter, pathFor } from "@/lib/kyc/steps";
import type { KycState, KycStep } from "@/types/kyc";

/** After a step saves: on to the next unsaved step, or to review when all are saved. */
export function useGoToNextStep(step: KycStep) {
  const router = useRouter();
  return useCallback(
    (state: KycState) => {
      router.push(pathFor(nextAfter(state, step)));
      router.refresh();
    },
    [router, step],
  );
}
