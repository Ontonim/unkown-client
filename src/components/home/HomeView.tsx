import { Suspense, type ReactNode } from "react";
import { getHome } from "@/lib/api/browse-data";
import { getWalletSummary } from "@/lib/api/investor-data";
import { getInvestments, getPortfolioSummary } from "@/lib/api/portfolio-data";
import type { User } from "@/types/auth";
import { BrandPanel } from "@/components/app-shell/BrandPanel";
import { AccountSummary } from "./AccountSummary";
import { CategoryChips } from "./CategoryChips";
import { Greeting } from "./Greeting";
import { HomeSearch } from "./HomeSearch";
import { HomeSection } from "./HomeSection";
import { LiveStrip } from "./LiveStrip";
import { HomeProductSections, ProductRailSkeleton, ProductRow } from "./ProductRail";
import { QuickActions } from "./QuickActions";
import { AutoRenewNudge, ReturningSoon } from "./ReturningSoon";
import { StartChecklist } from "./StartChecklist";

/** Home's top panel: the greeting, then either the get-started steps or the balance. */
function HomePanel({ username, children }: { username: string; children: ReactNode }) {
  return (
    <BrandPanel className="rounded-[28px] shadow-[0_18px_40px_-20px_rgb(11_31_58/0.6)]">
      <section className="p-5 sm:p-8">
        <Greeting username={username} />
        <div className="mt-5 sm:mt-6">{children}</div>
      </section>
    </BrandPanel>
  );
}

/**
 * Home is the investor's hub (docs/investor-app-plan.md, Home):
 * 1. the panel: the three get-started steps until the first investment, then the balance;
 * 2. four quick money actions once there is money or an investment (before that the
 *    steps are the one next step), then (desktop) a search bar that opens Explore;
 * 3. what is happening on Unisonex today and what is paying out soon;
 * 4. category chips, then products in compact card rows and ranked lists,
 *    each product shown once (a section with nothing new hides);
 * The guides and support live in Account → Help and guides, not here.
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
    <div className="stagger space-y-8 lg:space-y-10">
      <div className="space-y-4 lg:space-y-6">
        <HomePanel username={user.username}>
          {started ? <AccountSummary userKey={user.username} nextPayout={nextPayout} /> : <StartChecklist kycStatus={user.kycStatus} hasMoney={hasMoney} hasInvested={hasInvested} />}
        </HomePanel>
        {(hasMoney || hasInvested) && <QuickActions />}
        {/* Phones and tablets search from the top bar; desktop keeps the wide field here. */}
        <div className="hidden lg:block">
          <HomeSearch />
        </div>
      </div>

      <Suspense fallback={null}>
        <LiveStrip />
      </Suspense>

      {returning.length > 0 && <ReturningSoon investments={returning} />}
      <AutoRenewNudge investments={returning} />

      <Suspense fallback={null}>
        <CategoryChips />
      </Suspense>

      {suggested.length > 0 && (
        <HomeSection id="suggested-title" title="Picked for you" href="/app/explore">
          <ProductRow products={suggested} />
        </HomeSection>
      )}

      <Suspense fallback={<ProductRailSkeleton />}>
        <HomeProductSections alreadyShown={suggested.map((p) => p.slug)} />
      </Suspense>
    </div>
  );
}
