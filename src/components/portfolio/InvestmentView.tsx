"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { payoutFeePercent } from "@/data/site";
import { useInvestmentPage } from "@/hooks/portfolio/usePortfolioScreens";
import { changeText, investPath } from "@/lib/invest/invest";
import { percentText, roundResult } from "@/lib/invest/round";
import {
  calculatingText,
  countdownLabel,
  feeText,
  formatUnitValue,
  investmentHref,
  profitText,
  termText,
  unitChangeText,
  type InvestmentPhase,
} from "@/lib/portfolio/portfolio";
import { formatCents } from "@/lib/utils/format";
import { formatStamp, formatWhen } from "@/lib/wallet/format";
import type { Investment, InvestmentEvent, InvestmentStep } from "@/types/investment";
import { ButtonLink, Icon } from "@/components/ui";
import { planLabels } from "@/components/products/planLabels";
import { CancelSheet } from "@/components/invest/CancelSheet";
import { Countdown } from "@/components/invest/Countdown";
import { cn } from "@/lib/utils/cn";
import { AutoRenewSwitch } from "./AutoRenewSwitch";
import { InvestmentTimeline } from "./InvestmentTimeline";
import { InvestmentProgress } from "./InvestmentProgress";

const badges: Record<InvestmentPhase, { text: string; tone: string }> = {
  counting: { text: "Active", tone: "bg-navy-50 text-navy-900" },
  calculating: { text: "Calculating", tone: "bg-caution-50 text-caution-700" },
  still_calculating: { text: "Calculating", tone: "bg-caution-50 text-caution-700" },
  paid_out: { text: "Completed", tone: "bg-success-50 text-success-700" },
  cancelled: { text: "Cancelled", tone: "bg-sand-100 text-ink-700" },
};

const tone = (cents: number) => (cents > 0 ? "text-success-700" : cents < 0 ? "text-danger-700" : "text-ink-500");

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-sm text-ink-500">{label}</dt>
      <dd className="tabular text-right text-[15px] text-ink-900">{children}</dd>
    </div>
  );
}

/**
 * One investment (flow F8): where it is now, then its figures, auto-renew,
 * the timeline, and Cancel during the first 15 minutes. A loss is shown with
 * the same weight as a profit.
 */
export function InvestmentView({ initial, events, progress = null }: { initial: Investment; events: InvestmentEvent[] | null; progress?: InvestmentStep[] | null }) {
  const page = useInvestmentPage(initial, events);
  const { investment: inv, phase, steps } = page;
  const money = (cents: number) => formatCents(cents, inv.currency);
  const low = inv.plan === "low_risk";
  const badge = badges[phase];
  const working = phase === "counting" || phase === "calculating" || phase === "still_calculating";
  const endUnit = phase === "paid_out" && inv.result ? inv.result.endUnitValue : inv.currentUnitValue;
  const round = roundResult(inv);

  return (
    <div className="space-y-6">
      <header>
        <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold", badge.tone)}>{badge.text}</span>
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink-900">
          <Link href={`/app/products/${encodeURIComponent(inv.product.slug)}`} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
            {inv.product.name}
          </Link>
        </h1>
        <p className="mt-1 text-sm text-ink-500">
          {inv.product.companyName} · {planLabels[inv.plan]} · {termText(inv)}
        </p>
      </header>

      <section aria-label="Where it is now" className="rounded-2xl border border-sand-200 p-5">
        {phase === "counting" && (
          <>
            <p className="text-sm text-ink-500">{countdownLabel(inv)}</p>
            <p className="mt-1 text-3xl font-semibold text-ink-900">
              <Countdown to={inv.maturesAt} />
            </p>
            <p className="mt-1 text-sm text-ink-700">at {formatWhen(inv.maturesAt)}</p>
            {round ? (
              <div className="mt-4 border-t border-sand-200 pt-4">
                {round.known ? (
                  <>
                    <p className="text-sm text-ink-500">You get back</p>
                    <p className="mt-0.5 text-[15px]">
                      <span className="tabular font-semibold text-ink-900">{money(round.payoutCents)}</span>{" "}
                      <span className={cn("tabular text-xs", tone(round.percent))}>{percentText(round.percent, true)}</span>
                    </p>
                    <p className="mt-1 text-xs text-ink-500">A fixed return, paid on the day. No fee.</p>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-ink-500">{low ? "Exact return" : "Result"}</p>
                    <p className="mt-0.5 text-[15px] text-ink-900">{low ? "Shown on the payout day" : `Shown at ${formatWhen(round.at)}`}</p>
                    <p className="mt-1 text-xs text-ink-500">
                      {low
                        ? "It is inside the range you saw when you invested, and was set before you invested."
                        : "The company set it before you invested. It can be a profit, a loss, or everything lost. You'll also see why."}
                    </p>
                  </>
                )}
              </div>
            ) : (
              <div className="mt-4 border-t border-sand-200 pt-4">
                <p className="text-sm text-ink-500">Worth now</p>
                <p className="mt-0.5 text-[15px]">
                  <span className="tabular font-semibold text-ink-900">{money(inv.currentValueCents)}</span>{" "}
                  <span className={cn("tabular text-xs", tone(inv.currentValueCents - inv.amountCents))}>
                    {inv.currentValueCents === inv.amountCents
                      ? "no change"
                      : `${changeText(inv.currentValueCents, inv.amountCents, money)} ${inv.currentValueCents > inv.amountCents ? "profit" : "loss"}`}
                  </span>
                </p>
                <p className="mt-1 text-xs text-ink-500">
                  {low
                    ? `Moves with the unit value until it unlocks. Your money is protected: you get back at least ${money(inv.amountCents)}.`
                    : "Moves with the unit value until it returns. Before fees, not paid yet."}
                </p>
              </div>
            )}
          </>
        )}

        {(phase === "calculating" || phase === "still_calculating") && (
          <div role="status" className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-caution-50 text-caution-700">
              <Icon name="clock" className="size-5" />
            </span>
            <span>
              <span className="block text-[15px] font-medium text-ink-900">{calculatingText(phase)}</span>
              <span className="mt-0.5 block text-sm text-ink-500">Ended at {formatWhen(inv.maturesAt)}. We&apos;ll update this page by itself.</span>
            </span>
          </div>
        )}

        {phase === "paid_out" && inv.result && (
          <>
            <p className="text-sm text-ink-500">{low ? "Unlocked and paid out" : "Paid out"}</p>
            <p className="tabular mt-1 text-3xl font-semibold text-ink-900">{money(inv.result.payoutCents)}</p>
            <p className="mt-1 text-[15px]">
              <span className={cn("tabular font-semibold", tone(inv.result.profitCents))}>{profitText(inv.result.profitCents, money)}</span>
              {round?.known && <span className={cn("tabular", tone(round.percent))}> ({percentText(round.percent, true)})</span>}
              <span className="text-ink-500"> · {feeText(inv.result.transactionFeeCents, money)}</span>
            </p>
            <p className="mt-1 text-sm text-ink-700">
              {inv.renewedToId ? "Renewed automatically" : "Back in your Available balance"}, {formatStamp(inv.result.paidOutAt)}.
            </p>
            {inv.round?.reason && (
              <p className="mt-3 rounded-xl bg-sand-50 px-3 py-2 text-sm text-ink-900">
                <span className="font-semibold">Why: </span>
                {inv.round.reason}
              </p>
            )}
          </>
        )}

        {phase === "cancelled" && (
          <p className="text-[15px] text-ink-700">
            Cancelled. <span className="tabular font-semibold text-ink-900">{money(inv.amountCents)}</span> went back to your Available balance. No fees.
          </p>
        )}
      </section>

      {progress && <InvestmentProgress steps={progress} />}

      {page.canCancel && (
        <div className="rounded-xl bg-sand-50 px-4 py-3 text-sm text-ink-700">
          <p>
            Changed your mind? You can cancel for <Countdown to={inv.cancellableUntil} className="font-semibold text-ink-900" /> more and get back{" "}
            {money(inv.amountCents)}.
          </p>
          <button
            type="button"
            onClick={page.askCancel}
            className="mt-2 inline-flex h-11 items-center text-sm font-semibold text-navy-700 underline-offset-4 hover:underline"
          >
            Cancel investment
          </button>
        </div>
      )}

      {phase === "paid_out" && (
        <div className="flex flex-col gap-2 sm:flex-row">
          {inv.renewedToId ? (
            <ButtonLink href={investmentHref(inv.renewedToId)}>See the renewed investment</ButtonLink>
          ) : (
            <>
              <ButtonLink href={investPath(inv.product.slug)}>Invest again</ButtonLink>
              <ButtonLink href="/app/wallet/withdraw" variant="secondary">
                Withdraw
              </ButtonLink>
            </>
          )}
        </div>
      )}
      {phase === "cancelled" && (
        <ButtonLink href="/app/explore" variant="secondary">
          Find another product
        </ButtonLink>
      )}

      <section aria-labelledby="figures-title">
        <h2 id="figures-title" className="text-lg font-semibold text-ink-900">
          Details
        </h2>
        <dl className="mt-2 divide-y divide-sand-200 border-y border-sand-200">
          <Row label="Invested">{money(inv.amountCents)}</Row>
          <Row label="Started">{formatStamp(inv.createdAt)}</Row>
          {!round && <Row label="Unit value at start">{formatUnitValue(inv.startUnitValue)}</Row>}
          {!round && phase !== "cancelled" && (
            <Row label={phase === "paid_out" ? "Unit value at the end" : "Unit value now"}>
              {formatUnitValue(endUnit)}{" "}
              <span className={cn("text-xs", tone(endUnit - inv.startUnitValue))}>{unitChangeText(inv.startUnitValue, endUnit)}</span>
            </Row>
          )}
          <Row label="Transaction fee">
            {phase === "paid_out" && inv.result
              ? inv.result.transactionFeeCents > 0
                ? money(inv.result.transactionFeeCents)
                : "None"
              : phase === "cancelled" || round
                ? "None"
                : `${payoutFeePercent}% of any profit, at payout`}
          </Row>
          {inv.renewedFromId && (
            <Row label="Renewed from">
              <Link href={investmentHref(inv.renewedFromId)} className="font-medium text-navy-700 underline-offset-4 hover:underline">
                Earlier investment
              </Link>
            </Row>
          )}
        </dl>
      </section>

      {phase !== "cancelled" && !round && (
        <section aria-labelledby="renew-title" className={cn(working && "rounded-2xl border border-sand-200 p-4")}>
          <h2 id="renew-title" className="sr-only">
            Auto-renew
          </h2>
          <AutoRenewSwitch investment={inv} />
        </section>
      )}

      <section aria-labelledby="timeline-title">
        <h2 id="timeline-title" className="text-lg font-semibold text-ink-900">
          Timeline
        </h2>
        <div className="mt-3">
          {steps ? <InvestmentTimeline steps={steps} /> : <p className="text-sm text-ink-500">The timeline didn&apos;t load. Refresh the page to try again.</p>}
        </div>
      </section>

      <CancelSheet
        open={page.open}
        amount={money(inv.amountCents)}
        pending={page.pending}
        canCancel={page.canCancel}
        error={page.error}
        onKeep={page.keep}
        onConfirm={() => void page.confirmCancel()}
      />
    </div>
  );
}
