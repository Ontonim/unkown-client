import { getWalletSummary } from "@/lib/api/investor-data";
import { getPortfolioSummary } from "@/lib/api/portfolio-data";
import { changeText } from "@/lib/invest/invest";
import { onDarkTone } from "@/components/app-shell/BrandPanel";
import { cn } from "@/lib/utils/cn";
import { formatCents } from "@/lib/utils/format";
import Link from "next/link";
import type { Investment } from "@/types/investment";
import { NextPayout } from "./NextPayout";
import { SinceLastVisit } from "./SinceLastVisit";
import { CountUpMoney, ErrorState, Skeleton } from "@/components/ui";

/** Inside the dark Home panel: total account value and what is free to use. */
export async function AccountSummary({ userKey, nextPayout }: { userKey: string; nextPayout: Investment | null }) {
  const [res, portfolio] = await Promise.all([getWalletSummary(), getPortfolioSummary()]);
  if (!res.ok) return <ErrorState title="Your balance didn't load" message={res.error.message} className="rounded-2xl bg-white" />;

  const w = res.data;
  const money = (cents: number) => formatCents(cents, w.currency);
  // How the running investments are doing right now; left out when nothing is running or it didn't load.
  const p = portfolio.ok && portfolio.data.investedNowCents > 0 ? portfolio.data : null;
  const change = p ? p.currentValueCents - p.investedNowCents : 0;
  return (
    <div aria-labelledby="account-value" role="group">
      <p id="account-value" className="text-sm text-pine-200">Total account value</p>
      <p className="tabular mt-2 text-4xl font-semibold tracking-[-0.03em] text-white sm:text-5xl">
        <CountUpMoney cents={w.totalCents} currency={w.currency} />
      </p>
      {p && (
        <p className="mt-3 inline-flex flex-wrap items-center gap-x-1.5 rounded-full bg-white/[0.08] px-3 py-1 text-sm">
          <span className={cn("tabular font-semibold", onDarkTone(change))}>
            {change === 0 ? "No change" : `${changeText(p.currentValueCents, p.investedNowCents, money)} ${change > 0 ? "profit" : "loss"}`}
          </span>
          <span className="text-pine-100">on what&apos;s running now</span>
        </p>
      )}
      {portfolio.ok && (
        <SinceLastVisit
          userKey={userKey}
          profitCents={portfolio.data.allTimeProfitCents + portfolio.data.currentValueCents - portfolio.data.investedNowCents}
          currency={w.currency}
        />
      )}
      <p className="mt-4 text-sm text-pine-100">
        <span className="tabular font-semibold text-white">{formatCents(w.availableCents, w.currency)}</span> available to invest or withdraw.{" "}
        <Link href="/app/portfolio" className="font-medium text-lime-400 underline-offset-4 hover:underline">
          See portfolio
        </Link>
      </p>
      {nextPayout && <NextPayout investment={nextPayout} />}
    </div>
  );
}

export function AccountSummarySkeleton() {
  return (
    <div className="rounded-3xl bg-pine-900 p-6 sm:p-8">
      <Skeleton className="h-3 w-24 bg-white/10!" />
      <Skeleton className="mt-3 h-8 w-52 bg-white/10!" />
      <div className="mt-6 border-t border-white/10 pt-6">
        <Skeleton className="h-3 w-32 bg-white/10!" />
        <Skeleton className="mt-3 h-10 w-48 bg-white/10!" />
      </div>
    </div>
  );
}
