import type { Deal } from "@/types/opportunity";

/** Share of the target raised so far, as a whole percent capped at 100. */
export const fundedPercent = (deal: Pick<Deal, "raised" | "targetRaise">) =>
  Math.min(Math.round((deal.raised / deal.targetRaise) * 100), 100);
