"use client";

import Link from "next/link";
import { useNow } from "@/hooks/shared/useNow";
import { useRefreshWhenDue } from "@/hooks/shared/useRefreshWhenDue";
import { durationText } from "@/lib/invest/invest";
import { returnsIn } from "@/lib/browse/format";
import { formatCents, formatShortDate } from "@/lib/utils/format";
import type { Investment } from "@/types/investment";
import { planLabels } from "@/components/products/planLabels";
import { Icon, LinkPendingChevron } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** How far through its term an investment is, 0 to 100. */
function progress(inv: Investment, now: number): number {
  const start = Date.parse(inv.createdAt);
  const end = Date.parse(inv.maturesAt);
  if (!(end > start)) return 100;
  return Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));
}

/** The time left, louder as it gets close: amber in the last hour, larger in the last minute. */
function TimeLeft({ inv, now }: { inv: Investment; now: number }) {
  const ms = Date.parse(inv.maturesAt) - now;
  if (ms <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 text-navy-700">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-green-500 motion-safe:animate-pulse" />
        {inv.plan === "low_risk" ? "Unlocking now" : "Returning now"}
      </span>
    );
  }
  if (ms >= 24 * HOUR) return <>{returnsIn(inv.maturesAt, now, inv.plan)}</>;
  const verb = inv.plan === "low_risk" ? "Unlocks in" : "Returns in";
  return (
    <span className={cn(ms < HOUR && "text-caution-700")}>
      {verb}{" "}
      <span className={cn("transition-[font-size] duration-300", ms < MINUTE && "text-base font-bold")}>{durationText(ms)}</span>
    </span>
  );
}

/**
 * The next payouts, counting down (flow F8), each with how far through its
 * term it is. When one reaches zero the screen asks the server again a few
 * seconds later, so the row turns into its result by itself.
 */
export function ReturningSoon({ investments }: { investments: Investment[] }) {
  const now = useNow(1_000);
  useRefreshWhenDue(investments.map((i) => i.maturesAt));
  return (
    <section aria-labelledby="returning-title">
      <h2 id="returning-title" className="text-[17px] font-semibold tracking-[-0.015em] text-ink-900 lg:text-lg">
        Returning soon
      </h2>
      <ul className="mt-3 divide-y divide-sand-200 overflow-hidden rounded-3xl border border-sand-200 bg-white">
        {investments.map((inv) => {
          const calculating = inv.status === "calculating";
          const pct = now === null ? 0 : calculating ? 100 : progress(inv, now);
          return (
            <li key={inv.id}>
              <Link href={`/app/portfolio/${inv.id}`} className="block px-4 py-3 transition-colors hover:bg-navy-50/60">
                {/* Phones: the status goes under the name, so neither the name nor the amount gets squeezed. */}
                <span className="flex min-h-10 items-center gap-3">
                  <span className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-3">
                    <span className="block min-w-0 sm:flex-1">
                      <span className="block truncate text-sm font-medium text-ink-900">{inv.product.name}</span>
                      <span className="block text-[13px] text-ink-500 sm:text-xs">
                        {planLabels[inv.plan]} · {formatCents(inv.amountCents, inv.currency)} invested
                      </span>
                    </span>
                    <span className="tabular mt-1 block text-sm font-semibold text-ink-900 sm:mt-0 sm:shrink-0 sm:text-right">
                      {calculating ? (
                        <span className="inline-flex items-center gap-1.5">
                          <span aria-hidden="true" className="size-1.5 rounded-full bg-green-500 motion-safe:animate-pulse" />
                          Working out your result
                        </span>
                      ) : now === null ? (
                        formatShortDate(inv.maturesAt)
                      ) : (
                        <TimeLeft inv={inv} now={now} />
                      )}
                    </span>
                  </span>
                  <LinkPendingChevron />
                </span>
                {/* The term so far: navy while it runs, with a green leading edge, like the funding bars. */}
                <span aria-hidden="true" className="mt-2 block h-1 overflow-hidden rounded-full bg-navy-50">
                  <span
                    className={cn(
                      "block h-full rounded-full transition-[width] duration-1000 ease-linear",
                      pct >= 100 ? "bg-green-500" : "bg-navy-500 shadow-[inset_-4px_0_0_var(--color-green-400)]",
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * In the last hour of an investment that won't renew: a quiet offer to run it
 * again. Opens the investment, where the auto-renew switch is; nothing
 * changes from here.
 */
export function AutoRenewNudge({ investments }: { investments: Investment[] }) {
  const now = useNow(30_000);
  if (now === null) return null;
  const inv = investments
    .filter((i) => i.status === "active" && !i.autoRenew)
    .map((i) => ({ i, ms: Date.parse(i.maturesAt) - now }))
    .filter(({ ms }) => ms > 0 && ms <= HOUR)
    .sort((a, b) => a.ms - b.ms)[0]?.i;
  if (!inv) return null;
  const minutes = Math.max(1, Math.ceil((Date.parse(inv.maturesAt) - now) / MINUTE));

  return (
    <Link
      href={`/app/portfolio/${inv.id}`}
      className="flex items-center gap-3 rounded-2xl border border-sand-200 px-4 py-3 transition-colors hover:border-navy-300 motion-safe:animate-fade-in"
    >
      <Icon name="refresh" className="size-5 shrink-0 text-navy-700" />
      <span className="min-w-0 flex-1 text-sm text-ink-700">
        <span className="font-semibold text-ink-900">{inv.product.name}</span> {inv.plan === "low_risk" ? "unlocks" : "returns"} in{" "}
        <span className="tabular">{minutes} min</span>. Want it to run again by itself?{" "}
        <span className="font-semibold text-navy-700">Turn on auto-renew</span>
      </span>
      <Icon name="chevronRight" className="size-4 shrink-0 text-ink-500" />
    </Link>
  );
}
