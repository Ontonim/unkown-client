"use client";

import { useAutoRenewSwitch } from "@/hooks/portfolio/usePortfolioScreens";
import type { Investment } from "@/types/investment";
import { FormError } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/**
 * Auto-renew on the investment page (flow F8). While the money is working the
 * investor can turn it on or off; afterwards it only says what it was.
 */
export function AutoRenewSwitch({ investment }: { investment: Investment }) {
  const { on, canChange, pending, error, toggle } = useAutoRenewSwitch(investment);
  const low = investment.plan === "low_risk";
  const explain = low
    ? `When it unlocks, lock it again for ${investment.lockDays} days while the product is open.`
    : "When it pays out, put the money back in for another 24 hours while the product is open.";

  if (!canChange) {
    return (
      <p className="text-sm text-ink-700">
        Auto-renew was <span className="font-medium text-ink-900">{on ? "on" : "off"}</span>.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex min-h-14 items-start gap-4">
        <span className="min-w-0 flex-1">
          <span id="auto-renew-label" className="block text-[15px] font-medium text-ink-900">
            Renew automatically
          </span>
          <span id="auto-renew-help" className="mt-0.5 block text-xs text-ink-500">
            {explain} If it closes, the money comes back to your wallet.
          </span>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="auto-renew-label"
          aria-describedby="auto-renew-help"
          aria-busy={pending}
          onClick={() => void toggle(!on)}
          disabled={pending}
          className="-mt-1.5 inline-flex h-11 w-14 shrink-0 items-center justify-center rounded-full disabled:cursor-wait"
        >
          {/* The track is drawn smaller than the button, which stays 44 px tall to tap. */}
          <span aria-hidden="true" className={cn("inline-flex h-8 w-13 items-center rounded-full p-1 transition-colors", on ? "bg-pine-900" : "bg-ink-900/20")}>
            <span className={cn("size-6 rounded-full bg-white shadow-sm transition-transform", on ? "translate-x-5" : "translate-x-0")} />
          </span>
        </button>
      </div>
      {error && <FormError>{error}</FormError>}
    </div>
  );
}
