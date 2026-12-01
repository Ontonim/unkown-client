"use client";

import { useAutoRenewSwitch } from "@/hooks/portfolio/usePortfolioScreens";
import type { Investment } from "@/types/investment";
import { FormError, Switch } from "@/components/ui";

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
      <Switch
        id="auto-renew"
        label="Renew automatically"
        help={`${explain} If it closes, the money comes back to your wallet.`}
        on={on}
        busy={pending}
        onChange={(next) => void toggle(next)}
      />
      {error && <FormError>{error}</FormError>}
    </div>
  );
}
