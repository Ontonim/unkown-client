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

/**
 * Phone and tablet: five tabs in a floating frosted-glass bar, lifted off the
 * bottom edge and clear of the home indicator.
 */
export function BottomTabBar({ pathname }: { pathname: string | null }) {
  if (!showsTabBar(pathname)) return null;
  const activeIndex = appNav.findIndex((item) => isAppNavActive(pathname, item.href));
  return (
    <nav
      aria-label="Main"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden"
    >
      <ul
        // Named so a page transition slides the screen under the bar while the bar stays put.
        // The name sits on the pill itself, so the transition can blur behind exactly its shape.
        style={{ viewTransitionName: "app-tabbar" }}
        className={cn(
          "pointer-events-auto relative mx-auto grid max-w-md grid-cols-5 gap-1 overflow-hidden rounded-[28px] p-1.5",
          // Glass: a translucent, strongly blurred surface with a bright rim and a soft lift.
          "border border-white/70 bg-white/65 backdrop-blur-3xl backdrop-saturate-[1.8]",
          "shadow-[0_12px_40px_-12px_rgb(15_23_42/0.28),0_2px_8px_-2px_rgb(15_23_42/0.08),inset_0_1px_0_rgb(255_255_255/0.9)]",
          // A faint sheen across the top half, like light on curved glass.
          "before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:h-1/2 before:bg-linear-to-b before:from-white/50 before:to-transparent",
        )}
      >
        {/*
         * The current tab's navy capsule. There is one, and it glides to the
         * tab you pick instead of jumping, so the bar shows where you went.
         * Its width is one grid column: (bar - padding - 4 gaps) / 5.
         */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-y-1.5 left-1.5 rounded-[22px] bg-navy-900",
            "shadow-[0_6px_16px_-6px_rgb(15_23_42/0.55),inset_0_1px_0_rgb(255_255_255/0.12)]",
            "transition-[translate,opacity,scale] duration-500 ease-luxe motion-reduce:transition-none",
            activeIndex < 0 && "scale-90 opacity-0",
          )}
          style={{
            width: "calc((100% - 0.75rem - 1rem) / 5)",
            translate: `calc(${Math.max(activeIndex, 0)} * (100% + 0.25rem)) 0`,
          }}
        />
        {appNav.map((item, i) => (
          <li key={item.href} className="relative z-10">
            <TabLink item={item} active={i === activeIndex} direction={tabDirection(activeIndex, i)} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

/**
 * Which way a page slides when you change tab: a tab to the right of the
 * current one slides the new screen in from the right, one to the left from
 * the left. From a screen that isn't a tab it simply rises in.
 */
function tabDirection(from: number, to: number): string[] | undefined {
  if (from === to) return undefined;
  if (from < 0) return ["tab-rise"];
  return [to > from ? "tab-forward" : "tab-back"];
}

function TabLink({ item, active, direction }: { item: AppNavItem; active: boolean; direction?: string[] }) {
  return (
    <Link
      href={item.href}
      transitionTypes={direction}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-14 flex-col items-center justify-center gap-0.5 rounded-[22px] text-[11px] tracking-[0.01em]",
        "transition-[color,background-color,transform] duration-300 ease-luxe active:scale-95",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-900/40",
        active
          ? // The capsule behind it is the bar's one strong mark; the icon takes the brand green.
            "font-semibold text-white"
          : "font-medium text-ink-500 hover:bg-white/60 hover:text-navy-900",
      )}
    >
      <Icon
        name={item.icon}
        className={cn("size-[21px] transition-transform duration-300 ease-luxe", active ? "-translate-y-px text-green-400" : "group-hover:-translate-y-px")}
        strokeWidth={active ? 2.1 : 1.7}
      />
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
        {appTopNav.map((item, i, all) => {
          const active = isAppNavActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                transitionTypes={tabDirection(all.findIndex((n) => isAppNavActive(pathname, n.href)), i)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center rounded-full px-2.5 text-sm font-medium transition-colors xl:px-4",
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
