"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useInvestmentPhase } from "@/hooks/portfolio/usePortfolioScreens";
import { useCountdown } from "@/hooks/shared/useCountdown";
import { countdownLabel, investmentHref, profitText, termText } from "@/lib/portfolio/portfolio";
import { formatCents } from "@/lib/utils/format";
import { formatStamp } from "@/lib/wallet/format";
import type { Investment } from "@/types/investment";
import { Icon, LinkPendingChevron } from "@/components/ui";
import { planLabels } from "@/components/products/planLabels";
import { Countdown } from "@/components/invest/Countdown";
import { cn } from "@/lib/utils/cn";

/**
 * One investment in Portfolio: product, plan, what was put in, and on the
 * right what it is worth now with its countdown, or what it paid out.
 */
export function InvestmentRow({ investment: inv }: { investment: Investment }) {
  const phase = useInvestmentPhase(inv);
  // Amber in the last hour, so what's about to pay out stands out in the list.
  const msLeft = useCountdown(inv.maturesAt);
  const soon = phase === "counting" && msLeft !== null && msLeft < 3_600_000;
  const money = (cents: number) => formatCents(cents, inv.currency);
  const low = inv.plan === "low_risk";

  let main = money(inv.currentValueCents);
  let sub: ReactNode = (
    <span className="inline-flex items-center gap-1.5 text-ink-500">
      <span aria-hidden="true" className="size-1.5 rounded-full bg-green-500 motion-safe:animate-pulse" />
      Working out your result
    </span>
  );
  if (phase === "counting") {
    sub = (
      <span className="text-ink-500">
        {countdownLabel(inv)} <Countdown to={inv.maturesAt} announce={false} className={cn("font-medium", soon ? "text-caution-700" : "text-ink-900")} />
      </span>
    );
  } else if (phase === "paid_out" && inv.result) {
    const { payoutCents, profitCents } = inv.result;
    main = money(payoutCents);
    sub = (
      <span className={cn(profitCents > 0 ? "text-success-700" : profitCents < 0 ? "text-danger-700" : "text-ink-500")}>
        {profitText(profitCents, money)}
      </span>
    );
  } else if (phase === "cancelled") {
    main = money(inv.amountCents);
    sub = <span className="text-ink-500">Cancelled, no fees</span>;
  }

  return (
    <li>
      <Link href={investmentHref(inv.id)} className="flex min-h-[72px] items-center gap-3 px-4 py-3 transition-colors hover:bg-navy-50/60">
        {/* The plan's colour at a glance: navy for Low risk, amber for High risk. */}
        <span
          aria-hidden="true"
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl",
            phase === "cancelled" ? "bg-sand-100 text-ink-400" : low ? "bg-navy-50 text-navy-700" : "bg-caution-50 text-caution-700",
          )}
        >
          <Icon name={low ? "shield" : "chart"} className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          {/* The start date and time tell two investments in the same product apart, even on the same day. */}
          <span className="flex items-baseline gap-2">
            <span className="min-w-0 truncate text-[15px] font-medium text-ink-900">{inv.product.name}</span>
            <span className="tabular shrink-0 text-xs text-ink-400" suppressHydrationWarning>
              {formatStamp(inv.createdAt)}
            </span>
          </span>
          <span className="block text-xs text-ink-500">
            {planLabels[inv.plan]} · {termText(inv)} · <span className="tabular">{money(inv.amountCents)}</span> in
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="tabular block text-[15px] font-semibold text-ink-900">{main}</span>
          <span className="tabular block text-xs">{sub}</span>
        </span>
        <LinkPendingChevron />
      </Link>
    </li>
  );
}
