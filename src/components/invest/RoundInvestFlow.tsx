"use client";

import { RISK_BOX_ID } from "@/hooks/invest/useInvestScreens";
import { useRoundInvestFlow } from "@/hooks/invest/useRoundInvest";
import { maxInvestCents } from "@/lib/invest/invest";
import { payoutRangeText, rangeText, ROUND_CANCEL_MINUTES, slotRangeText, slotText } from "@/lib/invest/round";
import { formatCents } from "@/lib/utils/format";
import { formatWhen } from "@/lib/wallet/format";
import type { ProductDetail, RoundInfo } from "@/types/browse";
import type { WalletSummary } from "@/types/wallet";
import { BrandPanel, PanelEyebrow } from "@/components/app-shell/BrandPanel";
import { ButtonLink, EmptyState, Field, FormError, Icon, StickyActionBar, SubmitButton, errorProps, inputClass } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { planLabels } from "@/components/products/planLabels";
import { InvestSteps } from "./InvestSteps";
import { InvestSuccess } from "./InvestSuccess";

/** The line under the main button: what can go wrong. */
function RoundRiskNote({ high }: { high: boolean }) {
  return (
    <p className="text-center text-[13px] text-ink-500 sm:text-xs">
      {high ? "You can lose everything you put in" : "Paid by the company, backed by our reserve fund"}
    </p>
  );
}

/** High risk: the slots the company opened, as one choice. */
function SlotPicker({ round, slot, onSlot, error }: { round: RoundInfo; slot: number | null; onSlot: (h: number) => void; error?: string }) {
  const slots = round.slotHours;
  return (
    <fieldset className="space-y-3">
      <legend className="text-[15px] font-semibold text-ink-900">How long?</legend>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {slots.map((h) => {
          const on = slot === h;
          return (
            <button
              key={h}
              type="button"
              aria-pressed={on}
              onClick={() => onSlot(h)}
              className={cn(
                "tabular min-h-12 rounded-2xl border py-1.5 text-sm font-semibold transition-colors",
                on ? "border-navy-900 bg-navy-900 text-white" : "border-sand-200 bg-white text-ink-900 hover:border-navy-300 hover:bg-navy-50",
              )}
            >
              {slotText(h)}
              {round.slots.find((s) => s.slotHours === h) && (
                <span className={cn("block text-xs font-medium", on ? "text-navy-100" : "text-ink-500")}>{slotRangeText(round.slots.find((s) => s.slotHours === h)!)}</span>
              )}
            </button>
          );
        })}
      </div>
      <p className="text-[13px] text-ink-500 sm:text-xs">
        The slot starts the moment you invest. Each slot shows its estimate: 1x is your money back, 0x is everything lost. The exact result and the
        reason are shown when the slot ends.
      </p>
      {error && <p className="text-[13px] font-medium text-danger-700">{error}</p>}
    </fieldset>
  );
}

/**
 * Invest in a funding round. Low risk: an amount, and what comes back on the
 * payout day at the fixed percent. High risk: a slot and an amount; the result
 * is hidden until the slot ends and can be a loss of everything. Then a review
 * with the risk box, then done with 5 minutes to cancel.
 */
export function RoundInvestFlow({ product, round, summary }: { product: ProductDetail; round: RoundInfo; summary: WalletSummary }) {
  const money = (cents: number) => formatCents(cents, summary.currency);
  const flow = useRoundInvestFlow(product, round, summary);
  const { stage, high, fields, error, notice } = flow;

  if (stage.name === "done") {
    return (
      <div className="space-y-6">
        <InvestSteps current={3} />
        <InvestSuccess initial={stage.investment} />
      </div>
    );
  }

  if (stage.name === "closed") {
    return (
      <EmptyState icon="clock" title={stage.message} action={<ButtonLink href="/app/explore">Find another product</ButtonLink>}>
        Nothing was taken from your wallet.
      </EmptyState>
    );
  }

  if (stage.name === "review") {
    const line = (label: string, value: string) => (
      <div className="flex items-start justify-between gap-4 px-4 py-3">
        <dt className="text-sm text-ink-500">{label}</dt>
        <dd className="tabular text-right text-sm font-medium text-ink-900">{value}</dd>
      </div>
    );
    return (
      <div data-step="review" className="space-y-6">
        <InvestSteps current={2} />
        <button
          type="button"
          onClick={flow.backToForm}
          className="-ml-2 inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-navy-700 hover:text-navy-900"
        >
          <Icon name="arrowRight" className="size-4 rotate-180" />
          {high ? "Change slot or amount" : "Change amount"}
        </button>
        {notice && <p className="rounded-xl border border-caution-700/20 bg-caution-50 px-4 py-3 text-sm text-ink-900">{notice}</p>}
        {error && <FormError>{error}</FormError>}

        <BrandPanel className="rounded-3xl">
          <section aria-labelledby="review-title" className="p-6">
            <h2 id="review-title">
              <PanelEyebrow>Check your investment</PanelEyebrow>
            </h2>
            <p className="tabular mt-2 text-4xl font-semibold tracking-[-0.03em] text-white">{money(stage.amountCents)}</p>
            <p className="mt-1 text-sm text-navy-100">
              into the <span className="font-semibold text-white">{product.name}</span> funding round
            </p>
            <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-white/10 pt-4">
              <div>
                <dt className="text-xs text-navy-200">Plan</dt>
                <dd className="mt-0.5 text-sm font-semibold text-white">
                  {high && flow.slot !== null ? `${planLabels.high_risk}, ${slotText(flow.slot)}` : `${planLabels.low_risk}, fixed return`}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-navy-200">{high ? "Result" : "Paid out"}</dt>
                <dd className="tabular mt-0.5 text-sm font-semibold text-white">
                  {high ? "When the slot ends" : round.payoutAt ? formatWhen(round.payoutAt) : "On the payout day"}
                </dd>
              </div>
            </dl>
          </section>
        </BrandPanel>

        <dl className="divide-y divide-sand-200 overflow-hidden rounded-2xl border border-sand-200 bg-white">
          {flow.reviewPayoutRange !== null && line(high ? "Estimate" : "You get back", `${payoutRangeText(flow.reviewPayoutRange, money)}${!high && round.returnRange ? ` (${rangeText(round.returnRange)})` : ""}`)}
          {!high && line("Exact return", "Shown on the payout day")}
          {high && line("Result", "Hidden until the slot ends: a profit, a loss, or everything lost")}
          {line("Fee", `${money(0)}. Only withdrawing from your wallet has a fee`)}
          {line("Cancel", `Free within ${ROUND_CANCEL_MINUTES} minutes`)}
        </dl>

        <div>
          <label
            className={cn(
              "flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition-colors",
              fields.acceptedRisk
                ? "border-danger-700 bg-danger-50/40"
                : flow.acceptedRisk
                  ? "border-navy-300 bg-navy-50/60"
                  : "border-ink-900/15 bg-white hover:border-navy-300",
            )}
          >
            <input
              id={RISK_BOX_ID}
              type="checkbox"
              checked={flow.acceptedRisk}
              onChange={(e) => flow.setAcceptedRisk(e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-navy-900"
              {...errorProps(RISK_BOX_ID, fields.acceptedRisk)}
            />
            <span className="text-[15px] text-ink-900">
              {high
                ? "I understand I can lose everything I put in, and I'll only see the result when the slot ends."
                : "I understand my money stays in this round until the payout day, and I can't withdraw it before then."}
            </span>
          </label>
          {fields.acceptedRisk && (
            <p id={`${RISK_BOX_ID}-error`} className="mt-2 text-[13px] font-medium text-danger-700">
              {fields.acceptedRisk}
            </p>
          )}
        </div>

        <StickyActionBar>
          <button
            type="button"
            onClick={() => void flow.confirm()}
            disabled={flow.investing}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-navy-900 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-navy-700 disabled:cursor-wait disabled:opacity-80"
          >
            {flow.investing ? "Investing…" : flow.unsure ? "Try again" : `Invest ${money(stage.amountCents)}`}
            {!flow.investing && <Icon name="arrowRight" className="size-4 text-green-400" />}
          </button>
          <RoundRiskNote high={high} />
        </StickyActionBar>
      </div>
    );
  }

  const min = product.limits.minInvestmentCents;
  const max = maxInvestCents(product.limits);
  return (
    <form onSubmit={flow.review} noValidate className="space-y-7">
      <InvestSteps current={1} />
      {error && <FormError>{error}</FormError>}

      {high ? (
        <SlotPicker round={round} slot={flow.slot} onSlot={flow.pickSlot} error={fields.slot} />
      ) : (
        <p className="flex items-start gap-2 rounded-2xl border border-sand-200 bg-white px-4 py-3 text-sm text-ink-700">
          <Icon name="shield" className="mt-0.5 size-4 shrink-0 text-navy-700" />
          <span>
            {round.returnRange && <span className="font-semibold text-ink-900">{rangeText(round.returnRange)} return</span>}
            {round.payoutAt && <>, paid on {formatWhen(round.payoutAt)}</>}. The exact percent is inside this range and shown on the payout day. If the round
            raises less than its target, the work still goes ahead.
          </span>
        </p>
      )}

      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-[15px] font-semibold text-ink-900">How much?</h2>
          <p className="text-[13px] text-ink-500 sm:text-xs">
            Available <span className="tabular font-semibold text-ink-900">{money(summary.availableCents)}</span>
          </p>
        </div>
        <Field
          id="invest-amount"
          label="Amount"
          error={fields.amount}
          hint={
            <>
              <span className="tabular">{money(min)}</span> to <span className="tabular">{money(max)}</span>
            </>
          }
        >
          <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-xl font-semibold text-ink-400" aria-hidden="true">
            $
          </span>
          <input
            id="invest-amount"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0.00"
            value={flow.amountText}
            onChange={(e) => flow.setAmountText(e.target.value)}
            className={cn(inputClass, "tabular h-14 pl-9 text-xl font-semibold")}
            {...errorProps("invest-amount", fields.amount)}
          />
        </Field>
      </section>

      <section aria-label="What comes back" aria-live="polite" className="rounded-2xl border border-sand-200 bg-white p-4 text-sm">
        {flow.payoutRange !== null && flow.amountCents !== null ? (
          <div className="space-y-2">
            <p className="tabular text-ink-900">
              <span className="font-semibold">{money(flow.amountCents)}</span> →{" "}
              <span className="font-semibold text-navy-700">{payoutRangeText(flow.payoutRange, money)}</span>
              {!high && round.payoutAt && <span className="text-ink-500"> on {formatWhen(round.payoutAt)}</span>}
            </p>
            {high && (
              <p className="flex items-start gap-2 text-ink-700">
                <Icon name="alert" className="mt-0.5 size-4 shrink-0 text-caution-700" />
                An estimate. You&apos;ll see the exact result, and why, when the slot ends.
              </p>
            )}
          </div>
        ) : high ? (
          <p className="flex items-start gap-2 text-ink-700">
            <Icon name="alert" className="mt-0.5 size-4 shrink-0 text-caution-700" />
            Pick a slot and an amount to see its estimate. The result can be a profit, a loss, or everything you put in.
          </p>
        ) : (
          <p className="text-ink-500">{flow.amountHint ? `${flow.amountHint}.` : "Enter an amount to see what comes back, and when."}</p>
        )}
      </section>

      {flow.needCents > 0 && (
        <p className="flex items-start gap-2 rounded-2xl bg-green-100 px-4 py-3 text-sm text-navy-950">
          <Icon name="wallet" className="mt-0.5 size-4 shrink-0 text-navy-700" />
          <span>
            You need <span className="tabular font-semibold">{money(flow.needCents)}</span> more. We&apos;ll take you to Deposit.
          </span>
        </p>
      )}

      <StickyActionBar>
        <SubmitButton busy={false} busyLabel="">
          {flow.needCents > 0 ? `Deposit ${money(flow.needCents)} to invest` : "Review investment"}
        </SubmitButton>
        <RoundRiskNote high={high} />
      </StickyActionBar>
    </form>
  );
}
