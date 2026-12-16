"use client";

import { useLiveFunding } from "@/hooks/browse/useBrowseScreens";
import { EXAMPLE_CENTS, profitExample, profitRangeText, totalBack } from "@/lib/browse/profit";
import { rangeText, roundDate, roundShortText } from "@/lib/invest/round";
import { formatCents, formatMoney } from "@/lib/utils/format";
import type { ProductDetail } from "@/types/browse";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { glassTile } from "@/components/app-shell/BrandPanel";
import { planLabels } from "./planLabels";
import { TimeLeft } from "./TimeLeft";
import { OpensIn } from "./OpensIn";
import { FundingBar } from "./Visuals";

/** A value that flashes when it changes. Keyed on the value, so the flash replays. */
function Live({ value, className }: { value: string; className?: string }) {
  return (
    <span key={value} className={cn("-mx-1 rounded px-1 motion-safe:animate-flash", className)}>
      {value}
    </span>
  );
}

/**
 * Estimate, time left, funding and limits on the navy panel, kept live: the
 * product is re-read every 15 seconds (or streamed once the API has it), so
 * the bar moves and new investors show while the page is open.
 */
export function LiveFunding({ initial, where }: { initial: ProductDetail; where: "phone" | "desktop" }) {
  const { product, updatedAt } = useLiveFunding(initial, where);

  const money = (c: number) => formatCents(c, product.campaign.currency);
  const round = product.funding;
  const dollars = (c: number) => formatMoney(c / 100);
  // The same $1,000 example as the cards on Home, or the most one person can put in when that is less.
  const exampleCents = Math.min(EXAMPLE_CENTS, product.limits.maxInvestmentCents);
  const example = profitExample(product, exampleCents);
  const back = example ? totalBack(example) : null;
  const canLose = !!back && back.minCents < exampleCents;
  const why = round
    ? round.plan === "low_risk"
      ? [round.returnRange && `${rangeText(round.returnRange)} return`, round.payoutAt ? `Paid ${roundDate(round.payoutAt)}` : "Paid on the payout day"]
      : [roundShortText(round), "You can lose money"]
    : [product.estimate && (product.estimate.basis === "history_90d" ? "Based on the last 90 days" : "Company forecast"), canLose ? "You can lose money" : "Not guaranteed"];
  const facts: { label: string; value: string; live?: boolean }[] = [
    { label: "Minimum", value: money(product.limits.minInvestmentCents) },
    { label: "Space left", value: money(product.limits.spaceLeftCents), live: true },
    ...(round ? [] : [{ label: "Investors' share", value: `${product.investorSharePercent}% of profit` }]),
  ];

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 text-[13px] text-navy-100">{back ? `Put in ${dollars(exampleCents)}, you could get back` : "What could come back"}</p>
          <p className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1 text-xs font-semibold text-white">
            <Icon name="clock" className="size-3.5 text-navy-200" />
            {product.campaign.status === "scheduled" ? <OpensIn startsAt={product.campaign.startsAt} /> : <TimeLeft endsAt={product.campaign.endsAt} />}
          </p>
        </div>
        {back ? (
          <>
            <p className="tabular mt-1 text-3xl font-semibold tracking-[-0.02em] text-white">{profitRangeText(back, dollars, false)}</p>
            <p className="mt-1 text-[13px] text-navy-100">{why.filter(Boolean).join(" · ")}</p>
          </>
        ) : (
          <p className="mt-1 text-2xl font-semibold text-white">No estimate yet</p>
        )}
      </div>

      <FundingBar campaign={product.campaign} dark />

      <dl className="grid grid-cols-2 gap-2">
        {facts.map((f) => (
          <div key={f.label} className={cn("min-w-0 p-3", glassTile)}>
            <dt className="text-xs text-navy-200">{f.label}</dt>
            <dd className="tabular mt-0.5 truncate text-sm font-semibold text-white">{f.live && updatedAt ? <Live value={f.value} /> : f.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-center justify-between gap-2">
        {product.plans.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {product.plans.map((p) => (
              <span key={p} className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", p === "high_risk" ? "bg-caution-50 text-caution-700" : "bg-navy-50 text-navy-700")}>
                {planLabels[p]}
              </span>
            ))}
          </div>
        )}
        <p className="flex items-center gap-1.5 text-xs text-navy-200">
          <span aria-hidden="true" className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-green-400 opacity-60 motion-reduce:animate-none" />
            <span className="relative inline-flex size-2 rounded-full bg-green-400" />
          </span>
          Live
        </p>
      </div>
    </div>
  );
}
