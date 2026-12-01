import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { brand } from "@/data/site";
import { APP_HOME } from "@/lib/navigation/app";
import { Monogram } from "@/components/ui";
import { AppTitle, AppTitleWithPath, BottomTabBar, BottomTabBarWithPath, KycBannerSlot, SideNav, SideNavWithPath } from "./AppNav";
import { KycBanner } from "./KycBanner";
import { BalanceChip, BalanceChipSkeleton, NotificationBell, NotificationBellLink } from "./TopBarParts";

/**
 * The signed-in app's frame. Phones get a top bar and five bottom tabs;
 * desktop (lg and up) gets a side nav instead of the tabs. Every part that
 * reads the path or the API has its own Suspense boundary, so the frame
 * paints at once and fills in.
 */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <Suspense fallback={<SideNav pathname={null} />}>
          <SideNavWithPath />
        </Suspense>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <header className="sticky top-0 z-30 border-b border-sand-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4 sm:px-6 lg:px-10">
            <Link href={APP_HOME} aria-label={`${brand.name} home`} className="-ml-1.5 flex size-11 shrink-0 items-center justify-center lg:hidden">
              <Monogram className="size-8" />
            </Link>
            <div className="min-w-0 flex-1">
              <Suspense fallback={<AppTitle pathname={null} />}>
                <AppTitleWithPath />
              </Suspense>
            </div>
            <Suspense fallback={<NotificationBellLink unread={null} />}>
              <NotificationBell />
            </Suspense>
            <Suspense fallback={<BalanceChipSkeleton />}>
              <BalanceChip />
            </Suspense>
          </div>
        </header>

        <Suspense fallback={null}>
          <KycBannerSlot>
            <KycBanner />
          </KycBannerSlot>
        </Suspense>

        {/* Bottom padding keeps the last content clear of the tab bar on phones. */}
        <main id="main" className="flex-1 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-12">
          {children}
        </main>
      </div>

      <Suspense fallback={<BottomTabBar pathname={null} />}>
        <BottomTabBarWithPath />
      </Suspense>
    </div>
  );
}

/** The width and side padding every app screen uses. */
export function AppPage({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-5xl px-4 pt-5 sm:px-6 lg:px-10 lg:pt-10">{children}</div>;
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
