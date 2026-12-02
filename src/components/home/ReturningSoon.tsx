"use client";

import Link from "next/link";
import { useNow } from "@/hooks/shared/useNow";
import { returnsIn } from "@/lib/browse/format";
import { formatCents, formatShortDate } from "@/lib/utils/format";
import type { Investment } from "@/types/investment";
import { planLabels } from "@/components/products/planLabels";

/** The next payouts, counting down (flow F8). Rows open the investment in Portfolio. */
export function ReturningSoon({ investments }: { investments: Investment[] }) {
  const now = useNow(30_000);
  return (
    <section aria-labelledby="returning-title">
      <h2 id="returning-title" className="text-lg font-semibold text-ink-900">
        Returning soon
      </h2>
      <ul className="mt-3 divide-y divide-sand-200 rounded-2xl border border-sand-200">
        {investments.map((inv) => (
          <li key={inv.id}>
            <Link href={`/app/portfolio/${inv.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-pine-50/60">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink-900">{inv.product.name}</span>
                <span className="block text-xs text-ink-500">
                  {planLabels[inv.plan]} · {formatCents(inv.amountCents, inv.currency)} invested
                </span>
              </span>
              <span className="tabular text-right text-sm font-semibold text-ink-900">
                {inv.status === "calculating"
                  ? "Calculating"
                  : now === null
                    ? formatShortDate(inv.maturesAt)
                    : returnsIn(inv.maturesAt, now, inv.plan)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
