"use client";

import { currency } from "@/data/site";
import { useLiveFunding } from "@/hooks/browse/useBrowseScreens";
import { estimateText } from "@/lib/browse/format";
import { formatCents } from "@/lib/utils/format";
import type { ProductDetail } from "@/types/browse";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { planLabels } from "./planLabels";
import { TimeLeft } from "./TimeLeft";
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
  const estimate = estimateText(product.estimate);
  const facts = [
    { label: "Minimum", value: money(product.limits.minInvestmentCents) },
    { label: "Space left", value: money(product.limits.spaceLeftCents), live: true },
    { label: "Investors' share", value: `${product.investorSharePercent}% of profit` },
    { label: "Investors", value: product.campaign.investorCount.toLocaleString(currency.locale), live: true },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs text-navy-200">Estimated return</p>
          <p className="tabular mt-0.5 text-3xl font-semibold tracking-[-0.02em] text-green-400">{estimate ?? "Not yet"}</p>
          {product.estimate && (
            <p className="mt-0.5 text-xs text-navy-100">
              {product.estimate.basis === "history_90d" ? "Based on the last 90 days." : "Company forecast."} Not guaranteed.
            </p>
          )}
        </div>
        <p className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1 text-xs font-semibold text-white">
          <Icon name="clock" className="size-3.5 text-green-400" />
          <TimeLeft endsAt={product.campaign.endsAt} />
        </p>
      </div>

      <FundingBar campaign={product.campaign} dark />

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-white/10 pt-4">
        {facts.map((f) => (
          <div key={f.label} className="min-w-0">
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
