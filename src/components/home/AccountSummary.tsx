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
import { CountUpMoney, ErrorState, Icon, Skeleton } from "@/components/ui";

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
      <div className="flex items-center justify-between gap-3">
        <p id="account-value" className="text-sm text-navy-200">Total account value</p>
        <Link
          href="/app/portfolio"
          className="group inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-white/10 pr-2.5 pl-3 text-xs font-semibold text-white transition-colors hover:bg-white/15"
        >
          Portfolio
          <Icon name="chevronRight" className="size-3.5 text-white transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
      <p className="tabular mt-1 text-[44px] leading-tight font-semibold tracking-[-0.035em] text-white sm:text-6xl">
        <CountUpMoney cents={w.totalCents} currency={w.currency} fractionClassName="text-navy-300" />
      </p>
      {p && (
        <p className="mt-3 inline-flex flex-wrap items-center gap-x-1.5 rounded-full bg-white/[0.08] px-3 py-1 text-sm">
          <span className={cn("tabular font-semibold", onDarkTone(change))}>
            {change === 0 ? "No change yet" : `${changeText(p.currentValueCents, p.investedNowCents, money)} ${change > 0 ? "profit" : "loss"}`}
          </span>
          <span className="text-navy-100">on running investments</span>
        </p>
      )}
      {portfolio.ok && (
        <SinceLastVisit
          userKey={userKey}
          profitCents={portfolio.data.allTimeProfitCents + portfolio.data.currentValueCents - portfolio.data.investedNowCents}
          currency={w.currency}
        />
      )}
      {/* What is free to use sits in the top bar's balance chip on every screen, so it isn't repeated here. */}
      {nextPayout && <NextPayout investment={nextPayout} />}
    </div>
  );
}

export function AccountSummarySkeleton() {
  return (
    <div className="rounded-3xl bg-navy-950 p-6 sm:p-8">
      <Skeleton className="h-3 w-24 bg-white/10!" />
      <Skeleton className="mt-3 h-8 w-52 bg-white/10!" />
      <div className="mt-6 border-t border-white/10 pt-6">
        <Skeleton className="h-3 w-32 bg-white/10!" />
        <Skeleton className="mt-3 h-10 w-48 bg-white/10!" />
      </div>
    </div>
  );
}
