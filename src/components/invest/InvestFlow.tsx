"use client";

import { payoutFeePercent } from "@/data/site";
import { RISK_BOX_ID, UNSURE_MESSAGE, useInvestFlow } from "@/hooks/invest/useInvestScreens";
import { maxInvestCents } from "@/lib/invest/invest";
import { formatCents } from "@/lib/utils/format";
import { formatWhen } from "@/lib/wallet/format";
import type { ProductDetail } from "@/types/browse";
import type { WalletSummary } from "@/types/wallet";
import { ButtonLink, EmptyState, Field, FormError, Icon, Skeleton, StickyActionBar, SubmitButton, errorProps, inputClass } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { planLabels } from "@/components/products/planLabels";
import { EstimateTable } from "./EstimateTable";
import { InvestSuccess } from "./InvestSuccess";
import { PlanPicker } from "./PlanPicker";

/**
 * Invest (flows F4 and F5): plan, lock and amount with a live estimate, then
 * a review with the return time, fees, auto-renew and the risk box, then the
 * countdown with 15 minutes to cancel (F7). When the wallet is short, the main
 * button deposits the difference and comes back here.
 */
export function InvestFlow({ product, summary }: { product: ProductDetail; summary: WalletSummary }) {
  const money = (cents: number) => formatCents(cents, summary.currency);
  const flow = useInvestFlow(product, summary);
  const { stage, plan, lockDays, fields, error, notice } = flow;

  /* ---------------------------------------------------------------- done */
  if (stage.name === "done") return <InvestSuccess initial={stage.investment} />;

  /* -------------------------------------------------------------- closed */
  if (stage.name === "closed") {
    return (
      <EmptyState
        icon="clock"
        title={stage.message}
        action={
          <div className="flex flex-col gap-2">
            <ButtonLink href="/app/explore">Find another product</ButtonLink>
            <ButtonLink href={`/app/products/${encodeURIComponent(product.slug)}`} variant="secondary">
              Back to product
            </ButtonLink>
          </div>
        }
      >
        Nothing was taken from your wallet.
      </EmptyState>
    );
  }

  /* -------------------------------------------------------------- review */
  if (stage.name === "review" && plan) {
    const { estimate } = stage;
    const low = plan === "low_risk";
    const line = (label: string, value: string) => (
      <div className="flex items-start justify-between gap-4 py-3">
        <dt className="text-sm text-ink-500">{label}</dt>
        <dd className="tabular text-right text-sm font-medium text-ink-900">{value}</dd>
      </div>
    );
    const unsure = error === UNSURE_MESSAGE;
    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={flow.backToForm}
          className="-ml-2 inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-ink-500 hover:text-ink-900"
        >
          <Icon name="arrowRight" className="size-4 rotate-180" />
          Change amount
        </button>
        <h2 className="text-xl font-semibold text-ink-900">Check your investment</h2>
        {notice && <p className="rounded-xl border border-caution-700/20 bg-caution-50 px-4 py-3 text-sm text-ink-900">{notice}</p>}
        {error && <FormError>{error}</FormError>}

        <dl className="divide-y divide-sand-200 border-y border-sand-200">
          {line("Product", product.name)}
          {line("Plan", low ? `${planLabels[plan]}, locked ${lockDays} days` : `${planLabels[plan]}, 24 hours`)}
          {line("Amount", money(estimate.amountCents))}
          {line(low ? "Unlocks" : "Comes back", formatWhen(estimate.returnsAt))}
          {line("Fee to invest", `${money(0)}`)}
          {line("Transaction fee", `${payoutFeePercent}% of any profit, at payout`)}
        </dl>

        <section aria-label="Estimate" className="rounded-2xl border border-sand-200 p-4">
          <EstimateTable estimate={estimate} showWhen={false} />
        </section>

        {low && (
          <p className="text-sm font-medium text-ink-900">
            Locked until {formatWhen(estimate.returnsAt)}. You can&apos;t withdraw it before then.
          </p>
        )}

        <label className="flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border border-ink-900/15 px-4 py-3">
          <input
            type="checkbox"
            checked={flow.autoRenew}
            onChange={(e) => flow.setAutoRenew(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-pine-900"
          />
          <span>
            <span className="block text-[15px] font-medium text-ink-900">Renew automatically</span>
            <span className="mt-0.5 block text-xs text-ink-500">
              {low
                ? `When it unlocks, lock it again for ${lockDays} days while the product is open.`
                : "When it pays out, put the money back in for another 24 hours while the product is open."}{" "}
              You can turn this off later.
            </span>
          </span>
        </label>

        <div>
          <label
            className={cn(
              "flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border px-4 py-3",
              fields.acceptedRisk ? "border-danger-700" : "border-ink-900/15",
            )}
          >
            <input
              id={RISK_BOX_ID}
              type="checkbox"
              checked={flow.acceptedRisk}
              onChange={(e) => flow.setAcceptedRisk(e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-pine-900"
              {...errorProps(RISK_BOX_ID, fields.acceptedRisk)}
            />
            <span className="text-[15px] text-ink-900">
              {low ? `I understand my money is locked for ${lockDays} days.` : "I understand I can lose money."}
            </span>
          </label>
          {fields.acceptedRisk && (
            <p id={`${RISK_BOX_ID}-error`} className="mt-2 text-[13px] font-medium text-danger-700">
              {fields.acceptedRisk}
            </p>
          )}
        </div>

        <p className="text-sm text-ink-500">Changed your mind? You can cancel within 15 minutes and get it all back.</p>

        <StickyActionBar>
          <button
            type="button"
            onClick={() => void flow.confirm()}
            disabled={flow.investing || flow.reviewing}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-pine-900 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-pine-700 disabled:cursor-wait disabled:opacity-80"
          >
            {flow.investing ? "Investing…" : unsure ? "Try again" : `Invest ${money(estimate.amountCents)}`}
          </button>
          <p className="text-center text-xs text-ink-500">Capital at risk</p>
        </StickyActionBar>
      </div>
    );
  }

  /* ---------------------------------------------------------------- form */
  const max = maxInvestCents(product.limits);
  return (
    <form onSubmit={flow.review} noValidate className="space-y-6">
      {error && <FormError>{error}</FormError>}

      <PlanPicker plans={product.plans} plan={plan} onPlan={flow.pickPlan} lock={flow.lowRiskLock} onLock={flow.pickLock} error={fields.plan} />

      <Field
        id="invest-amount"
        label="Amount"
        error={fields.amount}
        hint={
          <>
            <span className="tabular">{money(product.limits.minInvestmentCents)}</span> to <span className="tabular">{money(max)}</span>
            {product.limits.spaceLeftCents < product.limits.maxInvestmentCents && <> · only this much space is left</>}
          </>
        }
      >
        <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-base text-ink-500" aria-hidden="true">
          $
        </span>
        <input
          id="invest-amount"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={flow.amountText}
          onChange={(e) => flow.setAmountText(e.target.value)}
          className={cn(inputClass, "tabular pl-8 text-base")}
          {...errorProps("invest-amount", fields.amount)}
        />
      </Field>

      <section aria-label="Estimate" aria-live="polite" className="rounded-2xl border border-sand-200 p-4">
        {flow.estimate ? (
          <EstimateTable estimate={flow.estimate} />
        ) : flow.amountHint ? (
          <p className="text-sm text-ink-500">{flow.amountHint}. Change the amount to see an estimate.</p>
        ) : flow.estimateError ? (
          <p className="text-sm text-ink-500">{flow.estimateError}</p>
        ) : flow.estimating ? (
          <div className="space-y-2" aria-label="Working out the estimate">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : (
          <p className="text-sm text-ink-500">Enter an amount to see what you could get back, and when.</p>
        )}
      </section>

      <p className="flex items-center justify-between rounded-xl bg-sand-50 px-4 py-3 text-sm text-ink-700">
        <span>Available in your wallet</span>
        <span className="tabular font-semibold text-ink-900">{money(summary.availableCents)}</span>
      </p>

      <StickyActionBar>
        <SubmitButton busy={flow.reviewing} busyLabel="Working out the estimate…">
          {flow.needCents > 0 ? `Deposit ${money(flow.needCents)} to invest` : "Review investment"}
        </SubmitButton>
        <p className="text-center text-xs text-ink-500">Capital at risk</p>
      </StickyActionBar>
    </form>
  );
}
