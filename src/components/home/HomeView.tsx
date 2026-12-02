import { Suspense, type ReactNode } from "react";
import { getHome } from "@/lib/api/browse-data";
import { getWalletSummary } from "@/lib/api/investor-data";
import { getInvestments, getPortfolioSummary } from "@/lib/api/portfolio-data";
import type { User } from "@/types/auth";
import { BrandPanel } from "@/components/app-shell/BrandPanel";
import { AccountSummary } from "./AccountSummary";
import { CategoryChips } from "./CategoryChips";
import { Greeting } from "./Greeting";
import { HomeSection } from "./HomeSection";
import { LearnSection } from "./LearnSection";
import { LiveStrip } from "./LiveStrip";
import { ProductRail, ProductRailSkeleton, ProductRow } from "./ProductRail";
import { QuickActions } from "./QuickActions";
import { AutoRenewNudge, ReturningSoon } from "./ReturningSoon";
import { StartChecklist } from "./StartChecklist";

/** Home's top panel: the greeting, then either the get-started steps or the balance. */
function HomePanel({ username, children }: { username: string; children: ReactNode }) {
  return (
    <BrandPanel className="rounded-3xl">
      <section className="p-6 sm:p-8">
        <Greeting username={username} />
        <div className="mt-6">{children}</div>
      </section>
    </BrandPanel>
  );
}

/**
 * Home is the investor's hub (docs/investor-app-plan.md, Home):
 * 1. the panel: the three get-started steps until the first investment, then the balance;
 * 2. four quick money actions;
 * 3. what is happening on Vestora today and what is paying out soon;
 * 4. many ways in to products, in mixed layouts: card rows, category chips, ranked lists;
 * 5. a short reading list and how to reach support.
 * Each data section has its own Suspense boundary and hides itself if its read fails.
 */
export async function HomeView({ user }: { user: User }) {
  const [wallet, home, summary, completed] = await Promise.all([
    getWalletSummary(),
    getHome(),
    getPortfolioSummary(),
    getInvestments("completed"),
  ]);
  const hasMoney = wallet.ok && wallet.data.totalCents > 0;
  const hasInvested = (summary.ok && summary.data.investedNowCents > 0) || (completed.ok && completed.data.data.length > 0);
  const started = user.kycStatus === "approved" && hasInvested;
  const returning = home.ok ? home.data.returningSoon : [];
  const suggested = home.ok ? home.data.suggested : [];
  // The investor's own next payout, for one line in the panel.
  const nextPayout =
    returning
      .filter((i) => i.status === "active")
      .sort((a, b) => Date.parse(a.maturesAt) - Date.parse(b.maturesAt))[0] ?? null;

  return (
    <div className="stagger space-y-10">
      <div className="space-y-6">
        <HomePanel username={user.username}>
          {started ? <AccountSummary userKey={user.username} nextPayout={nextPayout} /> : <StartChecklist kycStatus={user.kycStatus} hasMoney={hasMoney} hasInvested={hasInvested} />}
        </HomePanel>
        <QuickActions />
      </div>

      <Suspense fallback={null}>
        <LiveStrip />
      </Suspense>

      {returning.length > 0 && <ReturningSoon investments={returning} />}
      <AutoRenewNudge investments={returning} />

      {suggested.length > 0 && (
        <HomeSection id="suggested-title" title="Picked for you" href="/app/explore">
          <ProductRow products={suggested} />
        </HomeSection>
      )}

      <Suspense fallback={null}>
        <CategoryChips />
      </Suspense>

      <Suspense fallback={<ProductRailSkeleton />}>
        <ProductRail id="closing-title" title="Closing soon" sort="ending_soon" />
      </Suspense>

      {/* Two short ranked lists side by side on desktop: a change of pace from the card rows. */}
      <div className="grid gap-10 lg:grid-cols-2">
        <Suspense fallback={null}>
          <ProductRail id="funded-title" title="Most popular" subtitle="by money raised" sort="most_funded" as="rows" />
        </Suspense>
        <Suspense fallback={null}>
          <ProductRail id="estimate-title" title="Highest estimates" subtitle="not guaranteed" sort="highest_estimate" as="rows" />
        </Suspense>
      </div>

      <Suspense fallback={<ProductRailSkeleton />}>
        <ProductRail id="newest-title" title="Just added" sort="newest" />
      </Suspense>

      <LearnSection />
    </div>
  );
}
