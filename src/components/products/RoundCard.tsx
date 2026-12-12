"use client";

import { useRoundPhases } from "@/hooks/invest/useRoundInvest";
import { rangeText, roundDate, roundExample, roundTotals, slotRangeText, slotText, type RoundPhase } from "@/lib/invest/round";
import { formatCents } from "@/lib/utils/format";
import type { ProductDetail, RoundInfo } from "@/types/browse";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

function PhaseList({ phases }: { phases: RoundPhase[] }) {
  return (
    <ol className="mt-4 space-y-3">
      {phases.map((p) => (
        <li key={p.key} className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
              p.state === "done" ? "bg-navy-500 text-white" : p.state === "now" ? "bg-green-400 text-navy-950" : "border border-sand-300",
            )}
          >
            {p.state === "done" && <Icon name="check" className="size-3" strokeWidth={2.6} />}
          </span>
          <span className="min-w-0 text-sm">
            <span className={cn("font-medium", p.state === "next" ? "text-ink-500" : "text-ink-900")}>{p.label}</span>
            {p.state === "now" && <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-navy-900">Now</span>}
            {p.at && <span className="tabular block text-[13px] text-ink-500 sm:text-xs">{roundDate(p.at)}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}

/**
 * A funding round on the product page: the company's own money and what it
 * is raising, the fixed return (Low risk) or the slots (High risk), and the
 * steps with their dates.
 */
export function RoundCard({ product, round }: { product: ProductDetail; round: RoundInfo }) {
  const money = (c: number) => formatCents(c, product.campaign.currency);
  const phases = useRoundPhases(round, product.campaign);
  const totals = roundTotals(round, product.campaign.targetCapCents);
  const high = round.plan === "high_risk";
  return (
    <section aria-labelledby="round-title" className="mt-8 rounded-2xl border border-sand-200 bg-white p-5">
      <h2 id="round-title" className="text-lg font-semibold text-ink-900">
        How this funding round works
      </h2>

      {totals.ownCents > 0 && (
        <dl className="tabular mt-4 grid grid-cols-3 gap-3 text-sm">
          <div>
            <dt className="text-ink-500">Company&apos;s own money</dt>
            <dd className="mt-0.5 font-semibold text-ink-900">{money(totals.ownCents)}</dd>
          </div>
          <div>
            <dt className="text-ink-500">Raising</dt>
            <dd className="mt-0.5 font-semibold text-ink-900">{money(totals.raisingCents)}</dd>
          </div>
          <div>
            <dt className="text-ink-500">Project total</dt>
            <dd className="mt-0.5 font-semibold text-navy-700">{money(totals.totalCents)}</dd>
          </div>
        </dl>
      )}

      {high ? (
        <div className="mt-4 space-y-2 text-sm text-ink-700">
          <p>
            Pick a slot: <span className="font-semibold text-ink-900">{round.slotHours.map(slotText).join(", ")}</span>. The slot starts the moment you invest.
          </p>
          {round.slots.length > 0 && (
            <ul className="tabular grid grid-cols-2 gap-2 sm:grid-cols-3">
              {round.slots.map((s) => (
                <li key={s.slotHours} className="rounded-xl border border-sand-200 px-3 py-2">
                  <span className="block text-xs text-ink-500">{slotText(s.slotHours)}</span>
                  <span className="font-semibold text-ink-900">{slotRangeText(s)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-ink-500">1x is your money back: $100 at 0.5x–1.5x comes back as $50 to $150.</p>
          <p className="flex items-start gap-2 rounded-xl bg-caution-50 px-3 py-2 text-ink-900">
            <Icon name="alert" className="mt-0.5 size-4 shrink-0 text-caution-700" />
            The company sets each slot&apos;s exact result in advance, inside its estimate. You see it, and the reason, when your slot ends: a profit, a loss, or
            everything lost.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-2 text-sm text-ink-700">
          {round.returnRange && (
            <p>
              <span className="font-semibold text-ink-900">{rangeText(round.returnRange)} return</span> on what you put in. For example,{" "}
              <span className="tabular font-semibold text-ink-900">{roundExample(round.returnRange, money)}</span>
              {round.payoutAt && <> on {roundDate(round.payoutAt)}</>}.
            </p>
          )}
          <p>The exact percent is inside this range. It is set by the company and shown on the payout day.</p>
          <p>If the round raises less than its target, the work still goes ahead.</p>
          <p>If the company doesn&apos;t pay back in time, our reserve fund pays you on the day.</p>
        </div>
      )}

      {phases && <PhaseList phases={phases} />}
    </section>
  );
}
