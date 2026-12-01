import type { Metadata } from "next";
import { Suspense } from "react";
import { getInvestments, getPortfolioSummary } from "@/lib/api/portfolio-data";
import { isInvestmentFilter } from "@/lib/portfolio/portfolio";
import type { InvestmentFilter } from "@/types/investment";
import { AppPage, AppPageTitle } from "@/components/app-shell/AppShell";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { PortfolioSummaryCard, PortfolioSummarySkeleton } from "@/components/portfolio/PortfolioSummaryCard";
import { PortfolioView } from "@/components/portfolio/PortfolioView";
import { ErrorState, PullToRefresh, Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Portfolio" };

export default function PortfolioPage({ searchParams }: PageProps<"/app/portfolio">) {
  return (
    <AppPage>
      <AppPageTitle>Portfolio</AppPageTitle>
      <PullToRefresh>
        <div className="lg:mt-4">
          <Suspense fallback={<PortfolioSkeleton />}>
            <PortfolioLoader searchParams={searchParams} />
          </Suspense>
        </div>
      </PullToRefresh>
    </AppPage>
  );
}

async function PortfolioLoader({ searchParams }: { searchParams: PageProps<"/app/portfolio">["searchParams"] }) {
  const raw = (await searchParams).status;
  const status = Array.isArray(raw) ? raw[0] : raw;
  const filter: InvestmentFilter = isInvestmentFilter(status) ? status : "active";
  return (
    <SignedIn path={filter === "active" ? "/app/portfolio" : `/app/portfolio?status=${filter}`}>
      {() => <PortfolioData filter={filter} />}
    </SignedIn>
  );
}

async function PortfolioData({ filter }: { filter: InvestmentFilter }) {
  const [summary, list] = await Promise.all([getPortfolioSummary(), getInvestments(filter)]);
  return (
    <div className="space-y-6">
      {summary.ok ? (
        <PortfolioSummaryCard summary={summary.data} />
      ) : (
        <ErrorState title="Your portfolio summary didn't load" message={summary.error.message} className="rounded-2xl border border-sand-200" />
      )}
      {list.ok ? (
        // A new tab is a new list: the key resets Show more.
        <PortfolioView key={filter} filter={filter} initial={list.data} />
      ) : (
        <ErrorState title="Your investments didn't load" message={list.error.message} className="rounded-2xl border border-sand-200" />
      )}
    </div>
  );
}

function PortfolioSkeleton() {
  return (
    <div className="space-y-6">
      <PortfolioSummarySkeleton />
      <Skeleton className="h-11 w-64 rounded-full" />
      <div className="space-y-2">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[72px] w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
