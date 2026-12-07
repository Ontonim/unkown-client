"use client";

import { useChoice } from "@/hooks/ui/useUi";
import { fundedPercent } from "@/lib/opportunities/funding";
import type { Deal } from "@/types/opportunity";
import { cn } from "@/lib/utils/cn";
import { DealCard } from "@/components/opportunities/DealCard";

/** Quick views over the open rounds. The full filters live on /opportunities. */
const views = {
  closing: { label: "Closing soon", fn: (a: Deal, b: Deal) => a.daysLeft - b.daysLeft },
  funded: { label: "Most funded", fn: (a: Deal, b: Deal) => fundedPercent(b) - fundedPercent(a) },
  minimum: { label: "Lowest minimum", fn: (a: Deal, b: Deal) => a.minInvestment - b.minInvestment },
} as const;

type ViewKey = keyof typeof views;

export function FeaturedDeals({ deals, count = 3 }: { deals: Deal[]; count?: number }) {
  const { value: view, choose: setView } = useChoice<ViewKey>("closing");
  const shown = [...deals].sort(views[view].fn).slice(0, count);

  return (
    <div>
      <div className="reveal flex flex-wrap gap-2" role="group" aria-label="Show open rounds by">
        {(Object.keys(views) as ViewKey[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={view === key}
            onClick={() => setView(key)}
            className={cn(
              "h-9 rounded-full px-4 text-[13px] font-medium transition-colors duration-300 ease-luxe",
              view === key
                ? "bg-navy-900 text-white"
                : "border border-ink-900/15 text-ink-700 hover:border-ink-900/40 hover:text-ink-900",
            )}
          >
            {views[key].label}
          </button>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3" aria-live="polite">
        {/* Phones show two cards (the button below opens the full list); larger screens show all. */}
        {shown.map((deal, i) => (
          <DealCard key={`${view}-${deal.slug}`} deal={deal} className={cn("reveal", i >= 2 && "max-md:hidden")} />
        ))}
      </div>
    </div>
  );
}
