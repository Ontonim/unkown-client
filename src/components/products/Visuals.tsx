import { currency } from "@/data/site";
import { fundedPercent, initialsOf } from "@/lib/browse/format";
import { cn } from "@/lib/utils/cn";
import { formatCents } from "@/lib/utils/format";
import type { ProductSummary } from "@/types/browse";
import { Icon } from "@/components/ui";

/*
 * Small building blocks shared by product cards, the product page and the
 * company page. Images come from the API's CDN, so plain <img> in a fixed
 * box: nothing moves when they load.
 */

export function CompanyLogo({
  name,
  logoUrl,
  size = "md",
}: {
  name: string;
  logoUrl: string | null;
  size?: "sm" | "md" | "lg";
}) {
  const box = size === "sm" ? "size-8 text-[11px]" : size === "md" ? "size-11 text-[13px]" : "size-16 text-base";
  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoUrl}
        alt=""
        loading="lazy"
        decoding="async"
        className={cn("shrink-0 rounded-lg border border-sand-200 object-cover", box)}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn("label-mono flex shrink-0 items-center justify-center rounded-lg bg-pine-900 text-white", box)}
    >
      {initialsOf(name)}
    </span>
  );
}

export function ProductImage({ src, className }: { src: string | null; className?: string }) {
  if (!src) {
    return (
      <span aria-hidden="true" className={cn("flex items-center justify-center bg-sand-100 text-ink-400", className)}>
        <Icon name="layers" className="size-8" />
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading="lazy" decoding="async" className={cn("object-cover", className)} />;
}

/** Raised so far against the target cap, as a bar with the numbers under it. */
export function FundingBar({ campaign, compact = false }: { campaign: ProductSummary["campaign"]; compact?: boolean }) {
  const pct = fundedPercent(campaign);
  return (
    <div>
      <div
        role="progressbar"
        aria-label="Funded"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className="h-1.5 overflow-hidden rounded-full bg-sand-100"
      >
        <div className={cn("h-full rounded-full", pct >= 100 ? "bg-pine-500" : "bg-pine-900")} style={{ width: `${pct}%` }} />
      </div>
      <p className={cn("tabular mt-1.5 text-ink-500", compact ? "text-xs" : "text-sm")}>
        <span className="font-semibold text-ink-900">{pct}%</span> of{" "}
        {formatCents(campaign.targetCapCents, campaign.currency)}
        {!compact && <> · {campaign.investorCount.toLocaleString(currency.locale)} investors</>}
      </p>
    </div>
  );
}
