"use client";

import { useCancelFlow } from "@/hooks/invest/useInvestScreens";
import { formatCents } from "@/lib/utils/format";
import { formatWhen } from "@/lib/wallet/format";
import type { Investment } from "@/types/investment";
import { ButtonLink, FormError, Icon, Sheet } from "@/components/ui";
import { planLabels } from "@/components/products/planLabels";
import { Countdown } from "./Countdown";

/**
 * After Confirm: the countdown has started, with a way to cancel for the
 * first 15 minutes (flow F7). Once cancelled, the money is back in Available.
 */
export function InvestSuccess({ initial }: { initial: Investment }) {
  const { investment, cancelled, canCancel, msLeft, open, error, pending, askCancel, keep, confirmCancel } = useCancelFlow(initial);
  const money = (cents: number) => formatCents(cents, investment.currency);
  const low = investment.plan === "low_risk";
  const productHref = `/app/products/${encodeURIComponent(investment.product.slug)}`;

  if (cancelled) {
    return (
      <div className="flex flex-col items-center px-2 py-10 text-center" role="status">
        <span className="flex size-14 items-center justify-center rounded-full bg-sand-100 text-ink-900">
          <Icon name="check" className="size-7" />
        </span>
        <h2 className="mt-4 text-xl font-semibold text-ink-900">Investment cancelled</h2>
        <p className="mt-1.5 max-w-sm text-[15px] text-ink-700">
          <span className="tabular font-semibold">{money(investment.amountCents)}</span> is back in your Available balance. No fees.
        </p>
        <div className="mt-6 flex w-full max-w-sm flex-col gap-2">
          <ButtonLink href="/app/explore">Find another product</ButtonLink>
          <ButtonLink href="/app/wallet" variant="secondary">
            Go to wallet
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center px-2 py-8 text-center">
      <div role="status" className="flex flex-col items-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-success-50 text-success-700 motion-safe:animate-pop">
          <Icon name="check" className="size-7" />
        </span>
        <h2 className="mt-4 text-xl font-semibold text-ink-900">Your investment has started</h2>
        <p className="mt-1.5 max-w-sm text-[15px] text-ink-700">
          <span className="tabular font-semibold">{money(investment.amountCents)}</span> in {investment.product.name}, {planLabels[investment.plan]}.
        </p>
      </div>

      <div className="mt-6 w-full max-w-sm rounded-2xl border border-sand-200 p-5">
        <p className="text-sm text-ink-500">{low ? "Unlocks in" : "Returns in"}</p>
        <p className="mt-1 text-3xl font-semibold text-ink-900">
          <Countdown to={investment.maturesAt} />
        </p>
        <p className="mt-1 text-sm text-ink-700">at {formatWhen(investment.maturesAt)}</p>
        <p className="mt-3 text-xs text-ink-500">
          Auto-renew is {investment.autoRenew ? "on" : "off"}.
          {low ? " You can't withdraw this money before it unlocks." : ""}
        </p>
      </div>

      <div className="mt-4 w-full max-w-sm text-sm">
        {canCancel ? (
          <div className="rounded-xl bg-sand-50 px-4 py-3 text-ink-700">
            <p>
              Changed your mind? You can cancel for <Countdown to={investment.cancellableUntil} className="font-semibold text-ink-900" /> more and get back{" "}
              {money(investment.amountCents)}.
            </p>
            <button
              type="button"
              onClick={askCancel}
              className="mt-2 inline-flex h-11 items-center text-sm font-semibold text-pine-700 underline-offset-4 hover:underline"
            >
              Cancel investment
            </button>
          </div>
        ) : (
          msLeft !== null && <p className="text-ink-500">Can no longer be cancelled.</p>
        )}
      </div>

      <div className="mt-6 flex w-full max-w-sm flex-col gap-2">
        <ButtonLink href="/app/portfolio">View in portfolio</ButtonLink>
        <ButtonLink href={productHref} variant="secondary">
          Back to product
        </ButtonLink>
      </div>

      <Sheet
        open={open}
        onClose={keep}
        title="Cancel this investment?"
        footer={
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => void confirmCancel()}
              disabled={pending || !canCancel}
              className="inline-flex h-12 w-full items-center justify-center rounded-full bg-pine-900 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-pine-700 disabled:cursor-wait disabled:opacity-80"
            >
              {pending ? "Cancelling…" : "Cancel investment"}
            </button>
            <button
              type="button"
              onClick={keep}
              className="inline-flex h-12 w-full items-center justify-center rounded-full border border-ink-900/15 px-6 text-[15px] font-semibold text-ink-900 hover:border-ink-900/40"
            >
              Keep investment
            </button>
          </div>
        }
      >
        <div className="space-y-3 text-left">
          {error && <FormError>{error}</FormError>}
          <p className="text-[15px] text-ink-700">
            You&apos;ll get back <span className="tabular font-semibold text-ink-900">{money(investment.amountCents)}</span>. No fees.
          </p>
          <p className="text-sm text-ink-500">It goes straight back to your Available balance.</p>
        </div>
      </Sheet>
    </div>
  );
}
