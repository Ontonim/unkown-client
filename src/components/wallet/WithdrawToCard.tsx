import Link from "next/link";
import { getWithdrawalAddresses } from "@/lib/api/wallet-data";
import { coinOn, shortAddress } from "@/lib/wallet/crypto";
import { formatWhen } from "@/lib/wallet/format";
import { newAddressHref } from "@/lib/wallet/withdraw";
import { Icon } from "@/components/ui";
import { glassTile } from "@/components/app-shell/BrandPanel";
import { cn } from "@/lib/utils/cn";

const linkClass = "inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full px-2 text-sm font-semibold text-white hover:bg-white/10";

/**
 * Where a withdrawal goes, inside the Wallet's navy panel: the saved address (a ready
 * one first) with Change, so the investor sees it before tapping Withdraw.
 * With none saved, the one step that has to come first.
 */
export async function WithdrawToCard() {
  const res = await getWithdrawalAddresses();
  if (!res.ok) return null;
  const all = res.data;
  const shown = all.find((a) => a.status === "ready") ?? all[0];

  return (
    <section aria-labelledby="withdraw-to-title" className={cn("flex items-center gap-3 py-2 pr-1.5 pl-3.5", glassTile)}>
      <Icon name="wallet" className="size-5 shrink-0 text-white" />
      <div className="min-w-0 flex-1 py-1">
        <h2 id="withdraw-to-title" className="text-[13px] text-navy-200 sm:text-xs">
          Withdraw to
        </h2>
        {shown ? (
          <>
            <p className="truncate text-sm font-medium text-white">
              {shown.label} <span className="tabular font-normal text-navy-200">· {shortAddress(shown.address)}</span>
            </p>
            <p className="truncate text-[13px] text-navy-200 sm:text-xs" suppressHydrationWarning>
              {shown.status === "ready" ? coinOn(shown.asset, shown.network) : `Ready from ${formatWhen(shown.readyAt)}`}
              {all.length > 1 && ` · ${all.length - 1} more saved`}
            </p>
          </>
        ) : (
          <p className="text-sm font-medium text-white">No address saved yet</p>
        )}
      </div>
      {shown ? (
        <Link href="/app/wallet/addresses" className={linkClass}>
          Change
          <Icon name="chevronRight" className="size-4" />
        </Link>
      ) : (
        <Link href={newAddressHref("addresses")} className={linkClass}>
          Add
          <Icon name="chevronRight" className="size-4" />
        </Link>
      )}
    </section>
  );
}

