"use client";

import { useCancelFlow } from "@/hooks/invest/useInvestScreens";
import { useVibrateOnce } from "@/hooks/ui/useUi";
import { formatCents } from "@/lib/utils/format";
import { formatWhen } from "@/lib/wallet/format";
import type { Investment } from "@/types/investment";
import { investmentHref } from "@/lib/portfolio/portfolio";
import Link from "next/link";
import { BrandPanel, PanelEyebrow } from "@/components/app-shell/BrandPanel";
import { ButtonLink, Icon } from "@/components/ui";
import { planLabels } from "@/components/products/planLabels";
import { CancelSheet } from "./CancelSheet";
import { Countdown } from "./Countdown";

/**
 * After Confirm: the countdown has started, with a way to cancel for the
 * cancel window: 15 minutes, 5 for a funding round (flow F7). Once cancelled, the money is back in Available.
 */
export function InvestSuccess({ initial }: { initial: Investment }) {
  const { investment, cancelled, canCancel, msLeft, open, error, pending, askCancel, keep, confirmCancel } = useCancelFlow(initial);
  // A short buzz on phones as the check pops in: the money has really gone in.
  useVibrateOnce([20, 40, 30]);
  const money = (cents: number) => formatCents(cents, investment.currency);
  const low = investment.plan === "low_risk";
  const round = investment.round !== null;
  const eyebrow = round ? (low ? "Paid out in" : "Result in") : low ? "Unlocks in" : "Returns in";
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
        <span className="flex size-16 items-center justify-center rounded-full bg-green-400 text-navy-950 ring-8 ring-green-400/25 motion-safe:animate-pop">
          <Icon name="check" className="size-8" strokeWidth={2.4} />
        </span>
        <h2 className="mt-5 text-2xl font-semibold tracking-[-0.02em] text-ink-900">Your investment has started</h2>
        <p className="mt-1.5 max-w-sm text-[15px] text-ink-700">
          <span className="tabular font-semibold">{money(investment.amountCents)}</span> in {investment.product.name}, {planLabels[investment.plan]}.
        </p>
      </div>

      <BrandPanel className="mt-6 w-full max-w-sm rounded-3xl">
        <div className="p-6">
          <PanelEyebrow>{eyebrow}</PanelEyebrow>
          <p className="tabular mt-2 text-4xl font-semibold tracking-[-0.03em] text-white">
            <Countdown to={investment.maturesAt} />
          </p>
          <p className="mt-1 text-sm text-navy-100">at {formatWhen(investment.maturesAt)}</p>
          {!round && (
            <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1 text-xs font-semibold text-white">
              <Icon name="refresh" className="size-3.5 text-green-400" />
              Auto-renew is {investment.autoRenew ? "on" : "off"}
            </p>
          )}
          {round && !low && <p className="mt-3 text-xs text-navy-100">You&apos;ll see the result when the slot ends.</p>}
          {low && <p className="mt-3 text-xs text-navy-100">You can&apos;t withdraw this money before {round ? "it's paid out" : "it unlocks"}.</p>}
        </div>
      </BrandPanel>

      <div className="mt-4 w-full max-w-sm text-sm">
        {canCancel ? (
          <div className="rounded-2xl border border-sand-200 bg-white px-4 py-3 text-ink-700">
            <p>
              Changed your mind? You can cancel for <Countdown to={investment.cancellableUntil} className="font-semibold text-ink-900" /> more and get back{" "}
              {money(investment.amountCents)}.
            </p>
            <button
              type="button"
              onClick={askCancel}
              className="mt-2 inline-flex h-11 items-center text-sm font-semibold text-navy-700 underline-offset-4 hover:underline"
            >
              Cancel investment
            </button>
          </div>
        ) : (
          msLeft !== null && <p className="text-ink-500">Can no longer be cancelled.</p>
        )}
      </div>

      <div className="mt-6 flex w-full max-w-sm flex-col gap-2">
        <ButtonLink href={investmentHref(investment.id)} arrow>
          View in portfolio
        </ButtonLink>
        <ButtonLink href={productHref} variant="secondary">
          Back to product
        </ButtonLink>
      </div>

      <p className="mt-8 text-sm text-ink-500">
        Or{" "}
        <Link href="/app/explore" className="font-medium text-navy-700 underline underline-offset-4">
          look at other products
        </Link>
        .
      </p>

      <CancelSheet
        open={open}
        amount={money(investment.amountCents)}
        pending={pending}
        canCancel={canCancel}
        error={error}
        onKeep={keep}
        onConfirm={() => void confirmCancel()}
      />
    </div>
  );
}
