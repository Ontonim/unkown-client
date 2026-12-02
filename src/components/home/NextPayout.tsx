"use client";

import Link from "next/link";
import { useCountdown } from "@/hooks/shared/useCountdown";
import { durationText } from "@/lib/invest/invest";
import type { Investment } from "@/types/investment";

/** One line in the Home panel about the investor's own next payout: "Premium tea blend returns in 3h 22m". */
export function NextPayout({ investment: inv }: { investment: Investment }) {
  const ms = useCountdown(inv.maturesAt);
  if (ms === null || ms <= 0) return null;
  const verb = inv.plan === "low_risk" ? "unlocks" : "returns";
  return (
    <p className="mt-4 flex items-center gap-2 border-t border-white/10 pt-4 text-sm text-pine-100">
      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-lime-500" />
      <span className="min-w-0">
        <Link href={`/app/portfolio/${inv.id}`} className="font-semibold text-white underline-offset-4 hover:underline">
          {inv.product.name}
        </Link>{" "}
        {verb} in <span className="tabular font-semibold text-lime-400">{durationText(ms)}</span>
      </span>
    </p>
  );
}
