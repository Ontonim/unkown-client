"use client";

import { useSinceLastVisit } from "@/hooks/home/useHome";
import { formatCents } from "@/lib/utils/format";
import { onDarkTone } from "@/components/app-shell/BrandPanel";
import { cn } from "@/lib/utils/cn";

const HOUR = 3_600_000;

function ago(since: number, now: number): string {
  const h = Math.floor((now - since) / HOUR);
  if (h < 1) return "earlier today";
  if (h < 24) return `${h} ${h === 1 ? "hour" : "hours"} ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

/**
 * "Since your visit 3 hours ago: +$12.40". Profit only (running and paid
 * out), so a deposit is never shown as earnings. Hidden on a first visit and
 * when nothing changed.
 */
export function SinceLastVisit({ userKey, profitCents, currency }: { userKey: string; profitCents: number; currency: string }) {
  const seen = useSinceLastVisit(userKey, profitCents);
  if (!seen || seen.diffCents === 0) return null;
  const { diffCents } = seen;
  const amount = formatCents(Math.abs(diffCents), currency);
  return (
    <p className="mt-2 text-sm text-pine-100 motion-safe:animate-fade-in">
      Since your visit {ago(seen.since, seen.now)}:{" "}
      <span className={cn("tabular font-semibold", onDarkTone(diffCents))}>
        {diffCents > 0 ? `+${amount} profit` : `−${amount} loss`}
      </span>
    </p>
  );
}
