"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { brand } from "@/data/site";
import { appNav, appSecondaryNav, appTitleFor, isAppNavActive, showsKycBanner, showsTabBar, APP_HOME, type AppNavItem } from "@/lib/navigation/app";
import { Icon, Monogram } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/*
 * The parts of the shell that depend on the current path. Each takes the
 * pathname as a prop and has a *WithPath wrapper that reads it, so the shell
 * can render them inside Suspense with a null-path fallback (Cache Components).
 */

/** Phone and tablet: five tabs fixed to the bottom of the screen, above the home indicator. */
export function BottomTabBar({ pathname }: { pathname: string | null }) {
  if (!showsTabBar(pathname)) return null;
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-sand-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5">
        {appNav.map((item) => (
          <li key={item.href}>
            <TabLink item={item} active={isAppNavActive(pathname, item.href)} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

function TabLink({ item, active }: { item: AppNavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
        active ? "text-pine-900" : "text-ink-400 hover:text-ink-900",
      )}
    >
      <Icon name={item.icon} className="size-6" strokeWidth={active ? 2 : 1.6} />
      {item.label}
    </Link>
  );
}

export function BottomTabBarWithPath() {
  return <BottomTabBar pathname={usePathname()} />;
}

/** Desktop: the same five items plus Watchlist and Notifications, in a column on the left. */
export function SideNav({ pathname }: { pathname: string | null }) {
  return (
    <div className="sticky top-0 flex h-dvh flex-col border-r border-sand-200 bg-white px-4 py-6">
      <Link href={APP_HOME} className="flex min-h-11 items-center gap-2.5 px-3 text-lg font-semibold tracking-[-0.02em] text-ink-900">
        <Monogram className="size-7" />
        {brand.name}
      </Link>
      <nav aria-label="Main" className="mt-8 flex flex-1 flex-col gap-6">
        <SideNavList items={appNav} pathname={pathname} />
        <SideNavList items={appSecondaryNav} pathname={pathname} />
      </nav>
    </div>
  );
}

function SideNavList({ items, pathname }: { items: AppNavItem[]; pathname: string | null }) {
  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => {
        const active = isAppNavActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                active ? "bg-pine-50 text-pine-900" : "text-ink-500 hover:bg-sand-50 hover:text-ink-900",
              )}
            >
              <Icon name={item.icon} className="size-5" strokeWidth={active ? 2 : 1.6} />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function SideNavWithPath() {
  return <SideNav pathname={usePathname()} />;
}

/** The page title in the top bar, on phones and tablets. From lg the page's own h1 shows instead. */
export function AppTitle({ pathname }: { pathname: string | null }) {
  return (
    <p aria-hidden="true" className="truncate text-lg font-semibold tracking-[-0.01em] text-ink-900 lg:hidden">
      {appTitleFor(pathname)}
    </p>
  );
}

export function AppTitleWithPath() {
  return <AppTitle pathname={usePathname()} />;
}

/** Shows the KYC banner everywhere except the identity check it points to. */
export function KycBannerSlot({ children }: { children: ReactNode }) {
  return showsKycBanner(usePathname()) ? children : null;
}
