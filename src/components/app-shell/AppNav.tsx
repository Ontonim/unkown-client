"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { appNav, appTopNav, appTitleFor, isAppNavActive, showsKycBanner, showsTabBar, APP_ACCOUNT, type AppNavItem } from "@/lib/navigation/app";
import { Icon } from "@/components/ui";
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
        "flex min-h-16 flex-col items-center justify-center gap-1 text-xs transition-colors",
        active ? "font-semibold text-navy-900" : "font-medium text-ink-400 hover:text-ink-900",
      )}
    >
      {/* The current tab sits in a green pill: the app's one bright "you are here". */}
      <span
        className={cn(
          "flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-300 ease-luxe",
          active ? "bg-green-400 text-navy-950" : "bg-transparent",
        )}
      >
        <Icon name={item.icon} className="size-[22px]" strokeWidth={active ? 2 : 1.6} />
      </span>
      {item.label}
    </Link>
  );
}

export function BottomTabBarWithPath() {
  return <BottomTabBar pathname={usePathname()} />;
}

/**
 * Desktop: the app's links in the top bar, like any consumer site. The
 * current one is a navy pill; the rest are plain text.
 */
export function TopNav({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul className="flex items-center gap-1">
        {appTopNav.map((item) => {
          const active = isAppNavActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center rounded-full px-4 text-sm font-medium transition-colors",
                  active ? "bg-navy-900 text-white" : "text-ink-500 hover:bg-navy-50 hover:text-navy-900",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function TopNavWithPath() {
  return <TopNav pathname={usePathname()} />;
}

/** Desktop: the avatar's place-holder while the account menu loads (a plain link to Account). */
export function AccountButton({ pathname }: { pathname: string | null }) {
  const active = isAppNavActive(pathname, APP_ACCOUNT);
  return (
    <Link
      href={APP_ACCOUNT}
      aria-label="Account"
      aria-current={active ? "page" : undefined}
      className={cn(
        "hidden size-11 items-center justify-center rounded-full bg-green-400 text-navy-950 transition-shadow hover:ring-4 hover:ring-green-400/30 lg:flex",
        active && "ring-2 ring-navy-900 ring-offset-2",
      )}
    >
      <Icon name="user" className="size-5" strokeWidth={1.8} />
    </Link>
  );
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
