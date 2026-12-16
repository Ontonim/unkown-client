"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { payoutFeePercent } from "@/data/site";
import { RISK_BOX_ID, UNSURE_MESSAGE, useInvestFlow } from "@/hooks/invest/useInvestScreens";
import { estimateText } from "@/lib/browse/format";
import { estimatePeriod, maxInvestCents } from "@/lib/invest/invest";
import { formatCents } from "@/lib/utils/format";
import { formatWhen } from "@/lib/wallet/format";
import type { ProductDetail } from "@/types/browse";
import type { Plan } from "@/types/investment";
import type { WalletSummary } from "@/types/wallet";
import { BrandPanel, glassTile, PanelEyebrow } from "@/components/app-shell/BrandPanel";
import { ButtonLink, EmptyState, Field, FormError, Icon, Skeleton, StickyActionBar, SubmitButton, errorProps, inputClass } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { planLabels } from "@/components/products/planLabels";
import { TimeLeft } from "@/components/products/TimeLeft";
import { CompanyLogo } from "@/components/products/Visuals";
import { EstimateTable } from "./EstimateTable";
import { InvestSteps } from "./InvestSteps";
import { InvestSuccess } from "./InvestSuccess";
import { PlanPicker } from "./PlanPicker";

/** Round amounts offered as one-tap chips, in cents, when they fit the product's limits. */
const QUICK_AMOUNTS = [5_000, 10_000, 25_000, 50_000, 100_000, 250_000];

/** The product being invested in, on phones; desktop keeps it in the side column (InvestAside). */
function ProductStrip({ product }: { product: ProductDetail }) {
  const estimate = estimateText(product.estimate);
  const period = estimatePeriod(product.plans);
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-sand-200 bg-white p-3 lg:hidden">
      <CompanyLogo name={product.company.name} logoUrl={product.company.logoUrl} size="md" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-ink-900">{product.name}</p>
        <p className="truncate text-[13px] text-ink-500 sm:text-xs">
          {product.company.name} · <TimeLeft endsAt={product.campaign.endsAt} />
        </p>
      </div>
      {estimate && (
        <div className="shrink-0 text-right">
          <p className="tabular text-sm font-semibold text-navy-700">{estimate}</p>
          <p className="text-[13px] text-ink-500 sm:text-xs">Est. return {period}</p>
        </div>
      )}
    </div>
  );
}

/**
 * Under the main button: what can go wrong with this plan. High risk can lose
 * money; Low risk protects what was put in, so only its profit is uncertain.
 */
function RiskNote({ plan }: { plan: Plan | null }) {
  return <p className="text-center text-[13px] text-ink-500 sm:text-xs">{plan === "low_risk" ? "Profit isn't guaranteed" : "Capital at risk"}</p>;
}

/** A labelled block of the form. */
function Block({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[15px] font-semibold text-ink-900">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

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
  if (stage.name === "done") {
    return (
      <div className="space-y-6">
        <InvestSteps current={3} />
        <InvestSuccess initial={stage.investment} />
      </div>
    );
  }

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
      <div className="flex items-start justify-between gap-4 px-4 py-3">
        <dt className="text-sm text-ink-500">{label}</dt>
        <dd className="tabular text-right text-sm font-medium text-ink-900">{value}</dd>
      </div>
    );
    const unsure = error === UNSURE_MESSAGE;
    return (
      <div data-step="review" className="space-y-6">
        <InvestSteps current={2} />
        <button
          type="button"
          onClick={flow.backToForm}
          className="-ml-2 inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-navy-700 hover:text-navy-900"
        >
          <Icon name="arrowRight" className="size-4 rotate-180" />
          Change plan or amount
        </button>
        {notice && <p className="rounded-xl border border-caution-700/20 bg-caution-50 px-4 py-3 text-sm text-ink-900">{notice}</p>}
        {error && <FormError>{error}</FormError>}

        {/* The decision in one glance: how much, into what, back when. */}
        <BrandPanel className="rounded-3xl">
          <section aria-labelledby="review-title" className="p-6">
            <h2 id="review-title">
              <PanelEyebrow>Check your investment</PanelEyebrow>
            </h2>
            <p className="tabular mt-2 text-4xl font-semibold tracking-[-0.03em] text-white">{money(estimate.amountCents)}</p>
            <p className="mt-1 text-sm text-navy-100">
              into <span className="font-semibold text-white">{product.name}</span>
            </p>
            <dl className="mt-5 grid grid-cols-2 gap-2">
              <div className={cn("min-w-0 p-3", glassTile)}>
                <dt className="text-xs text-navy-200">Plan</dt>
                <dd className="mt-0.5 text-sm font-semibold text-white">{low ? `${planLabels[plan]}, ${lockDays} days` : `${planLabels[plan]}, 24 hours`}</dd>
              </div>
              <div className={cn("min-w-0 p-3", glassTile)}>
                <dt className="text-xs text-navy-200">{low ? "Unlocks" : "Comes back"}</dt>
                <dd className="tabular mt-0.5 text-sm font-semibold text-white">{formatWhen(estimate.returnsAt)}</dd>
              </div>
            </dl>
          </section>
        </BrandPanel>

        <Block title="What could come back">
          <section aria-label="Estimate" className="rounded-2xl border border-sand-200 bg-white p-4">
            <EstimateTable estimate={estimate} showWhen={false} />
          </section>
        </Block>

        <dl className="divide-y divide-sand-200 overflow-hidden rounded-2xl border border-sand-200 bg-white">
          {line("Fee to invest", money(0))}
          {line("Transaction fee", `${payoutFeePercent}% of any profit, at payout`)}
          {line("Cancel", "Free within 15 minutes")}
        </dl>

        <label
          className={cn(
            "flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition-colors",
            flow.autoRenew ? "border-navy-300 bg-navy-50/60" : "border-ink-900/15 bg-white hover:border-navy-300",
          )}
        >
          <input
            type="checkbox"
            checked={flow.autoRenew}
            onChange={(e) => flow.setAutoRenew(e.target.checked)}
            className="mt-0.5 size-5 shrink-0 accent-navy-900"
          />
          <span>
            <span className="flex items-center gap-1.5 text-[15px] font-medium text-ink-900">
              <Icon name="refresh" className="size-4 text-navy-700" />
              Renew automatically
            </span>
            <span className="mt-0.5 block text-[13px] text-ink-500 sm:text-xs">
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
              "flex min-h-14 cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 transition-colors",
              fields.acceptedRisk ? "border-danger-700 bg-danger-50/40" : flow.acceptedRisk ? "border-navy-300 bg-navy-50/60" : "border-ink-900/15 bg-white hover:border-navy-300",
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
              {low ? `I understand my money is locked for ${lockDays} days, and I can't withdraw it before then.` : "I understand I can lose money."}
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
            disabled={flow.investing || flow.reviewing}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-navy-900 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-navy-700 disabled:cursor-wait disabled:opacity-80"
          >
            {flow.investing ? "Investing…" : unsure ? "Try again" : `Invest ${money(estimate.amountCents)}`}
            {!flow.investing && <Icon name="arrowRight" className="size-4" />}
          </button>
          <RiskNote plan={plan} />
        </StickyActionBar>
      </div>
    );
  }

  /* ---------------------------------------------------------------- form */
  const min = product.limits.minInvestmentCents;
  const max = maxInvestCents(product.limits);
  const toText = (cents: number) => (cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2));
  // One tap to a sensible amount: the minimum, round figures that fit, and everything available.
  const quick = [...new Set([min, ...QUICK_AMOUNTS.filter((c) => c > min && c <= max)])].slice(0, 4);
  // Round chips read "$250", not "$250.00".
  const chipText = (cents: number) => (cents % 100 === 0 ? money(cents).replace(/[.,]00(?=\D*$)/, "") : money(cents));
  const allAvailable = Math.min(summary.availableCents, max);
  return (
    <form onSubmit={flow.review} noValidate className="space-y-7">
      <InvestSteps current={1} />
      <ProductStrip product={product} />
      {error && <FormError>{error}</FormError>}

      <PlanPicker plans={product.plans} plan={plan} onPlan={flow.pickPlan} lock={flow.lowRiskLock} onLock={flow.pickLock} error={fields.plan} />

      <Block
        title="How much?"
        aside={
          <p className="text-[13px] text-ink-500 sm:text-xs">
            Available <span className="tabular font-semibold text-ink-900">{money(summary.availableCents)}</span>
          </p>
        }
      >
        <Field
          id="invest-amount"
          label="Amount"
          error={fields.amount}
          hint={
            <>
              <span className="tabular">{money(min)}</span> to <span className="tabular">{money(max)}</span>
              {product.limits.spaceLeftCents < product.limits.maxInvestmentCents && <> · only this much space is left</>}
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
        {/* One row on a phone that scrolls sideways, so the chips don't stack into rows. */}
        <div
          role="group"
          aria-label="Quick amounts"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
        >
          {quick.map((c) => {
            const on = flow.amountText === toText(c);
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                onClick={() => flow.setAmountText(toText(c))}
                className={cn(
                  "tabular h-11 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors",
                  on ? "border-navy-900 bg-navy-900 text-white" : "border-sand-200 bg-white text-ink-900 hover:border-navy-300 hover:bg-navy-50",
                )}
              >
                {chipText(c)}
                {c === min && <span className="sr-only"> (minimum)</span>}
              </button>
            );
          })}
          {allAvailable >= min && !quick.includes(allAvailable) && (
            <button
              type="button"
              aria-pressed={flow.amountText === toText(allAvailable)}
              onClick={() => flow.setAmountText(toText(allAvailable))}
              className={cn(
                "tabular h-11 shrink-0 rounded-full border px-4 text-sm font-semibold transition-colors",
                flow.amountText === toText(allAvailable) ? "border-navy-900 bg-navy-900 text-white" : "border-green-500 bg-green-100 text-navy-900 hover:bg-green-200",
              )}
            >
              {summary.availableCents > max ? `Max ${chipText(max)}` : "All available"}
            </button>
          )}
        </div>
      </Block>

      <Block title="What you could get back">
        <section aria-label="Estimate" aria-live="polite" className="rounded-2xl border border-sand-200 bg-white p-4">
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
            <p className="flex items-center gap-2 text-sm text-ink-500">
              <Icon name="chart" className="size-4 text-navy-500" />
              Pick an amount to see what you could get back, and when.
            </p>
          )}
        </section>
      </Block>

      {flow.needCents > 0 && (
        <p className="flex items-start gap-2 rounded-2xl bg-green-100 px-4 py-3 text-sm text-navy-950">
          <Icon name="wallet" className="mt-0.5 size-4 shrink-0 text-navy-700" />
          <span>
            You need <span className="tabular font-semibold">{money(flow.needCents)}</span> more. We&apos;ll take you to Deposit and bring you back here.{" "}
            <Link href="/app/wallet" className="font-semibold underline underline-offset-4">
              See wallet
            </Link>
          </span>
        </p>
      )}

      <StickyActionBar>
        <SubmitButton busy={flow.reviewing} busyLabel="Working out the estimate…">
          {flow.needCents > 0 ? `Deposit ${money(flow.needCents)} to invest` : "Review investment"}
        </SubmitButton>
        <RiskNote plan={plan} />
      </StickyActionBar>
    </form>
  );
}
