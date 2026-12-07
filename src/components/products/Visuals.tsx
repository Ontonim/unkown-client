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
  const box = size === "sm" ? "size-8 text-xs" : size === "md" ? "size-11 text-[13px]" : "size-16 text-base";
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
      className={cn("label-mono flex shrink-0 items-center justify-center rounded-lg bg-navy-900 text-green-400", box)}
    >
      {initialsOf(name)}
    </span>
  );
}

export function ProductImage({ src, name, className }: { src: string | null; name?: string; className?: string }) {
  if (!src) {
    // No photo yet: the product's initials on navy, like a company mark, rather than an empty grey box.
    return (
      <span
        aria-hidden="true"
        className={cn("flex items-center justify-center bg-navy-900 text-green-400", name ? "text-2xl font-semibold tracking-[-0.02em]" : "", className)}
      >
        {name ? initialsOf(name) : <Icon name="layers" className="size-8" />}
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading="lazy" decoding="async" className={cn("object-cover", className)} />;
}

/** Raised so far against the target cap, as a bar with the numbers under it. */
export function FundingBar({ campaign, compact = false, dark = false }: { campaign: ProductSummary["campaign"]; compact?: boolean; dark?: boolean }) {
  const pct = fundedPercent(campaign);
  return (
    <div>
      <div
        role="progressbar"
        aria-label="Funded"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className={cn("h-2 overflow-hidden rounded-full", dark ? "bg-white/10" : "bg-navy-50")}
      >
        {/* Navy while it fills, with a green leading edge; all green once fully funded. */}
        <div
          className={cn(
            "grow-x-in h-full rounded-full transition-[width] duration-700 ease-luxe [--d:150ms]",
            pct >= 100 ? "bg-green-500" : dark ? "bg-green-400" : "bg-navy-500 shadow-[inset_-6px_0_0_var(--color-green-400)]",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className={cn("tabular mt-1.5", dark ? "text-navy-100" : "text-ink-500", compact ? "text-[13px] sm:text-xs" : "text-sm")}>
        <span className={cn("font-semibold", dark ? "text-white" : "text-ink-900")}>{pct}%</span> of{" "}
        {formatCents(campaign.targetCapCents, campaign.currency)}
        {!compact && <> · {campaign.investorCount.toLocaleString(currency.locale)} investors</>}
      </p>
    </div>
  );
}
