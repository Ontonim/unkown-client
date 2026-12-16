import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { brand } from "@/data/site";
import { APP_HOME } from "@/lib/navigation/app";
import { Logo, Monogram } from "@/components/ui";
import {
  AccountButton,
  AppTitle,
  AppTitleWithPath,
  BottomTabBar,
  BottomTabBarWithPath,
  KycBannerSlot,
  TopNav,
  TopNavWithPath,
} from "./AppNav";
import { KycBanner } from "./KycBanner";
import { NavDirection } from "./NavDirection";
import { AccountMenuSlot, BalanceChip, BalanceChipSkeleton, NotificationBell } from "./TopBarParts";
import { BellPlaceholder } from "./TopBarMenus";
import { TopBarSearch } from "./TopBarSearch";

/**
 * The signed-in app's frame. Phones get a top bar and five bottom tabs;
 * desktop (lg and up) gets one top bar with the links in it, like a normal
 * site. There is deliberately no side nav: it made the app feel like an
 * admin dashboard. Every part that
 * reads the path or the API has its own Suspense boundary, so the frame
 * paints at once and fills in.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <NavDirection />
      {/* Named so page transitions slide the screen under it while the bar stays still. */}
      <header style={{ viewTransitionName: "app-header" }} className="sticky top-0 z-30 border-b border-ink-900/[0.06] bg-white/70 backdrop-blur-2xl backdrop-saturate-[1.8]">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6 lg:h-[72px] lg:gap-6 lg:px-10">
          <Link href={APP_HOME} aria-label={`${brand.name} home`} className="-ml-1.5 flex min-h-11 shrink-0 items-center gap-2.5 px-1.5">
            {/* Phones: the block icon only. Desktop: the full logo. */}
            <Monogram className="size-8 lg:hidden" />
            <Logo priority className="hidden lg:block lg:h-10" />
          </Link>
          {/* Phones: the screen's title. Desktop: the links, centred in the bar. */}
          <div className="min-w-0 flex-1 lg:flex lg:justify-center">
            <Suspense fallback={<AppTitle pathname={null} />}>
              <AppTitleWithPath />
            </Suspense>
            <Suspense fallback={<TopNav pathname={null} />}>
              <TopNavWithPath />
            </Suspense>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 lg:gap-2">
            <TopBarSearch />
            <Suspense fallback={<BellPlaceholder />}>
              <NotificationBell />
            </Suspense>
            <Suspense fallback={<BalanceChipSkeleton />}>
              <BalanceChip />
            </Suspense>
            <Suspense fallback={<AccountButton pathname={null} />}>
              <AccountMenuSlot />
            </Suspense>
          </div>
        </div>
      </header>

      <Suspense fallback={null}>
        <KycBannerSlot>
          <KycBanner />
        </KycBannerSlot>
      </Suspense>

      {/* Bottom padding keeps the last content clear of the tab bar on phones. */}
      <main id="main" className="flex-1 pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-16">
        {children}
      </main>

      <Suspense fallback={<BottomTabBar pathname={null} />}>
        <BottomTabBarWithPath />
      </Suspense>
    </div>
  );
}

/** The width and side padding every app screen uses. */
export function AppPage({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6 lg:px-10 lg:pt-10">{children}</div>;
}

/**
 * The screen's h1. On phones the top bar already shows the title, so the h1
 * is for screen readers there and visible from lg up.
 */
export function AppPageTitle({ children, visible = false }: { children: ReactNode; visible?: boolean }) {
  return (
    <h1 className={visible ? "text-2xl font-semibold tracking-[-0.02em] text-ink-900" : "sr-only lg:not-sr-only lg:text-2xl lg:font-semibold lg:tracking-[-0.02em] lg:text-ink-900"}>
      {children}
    </h1>
  );
}
