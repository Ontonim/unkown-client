import type { IconName } from "@/components/ui/Icon";

/**
 * Navigation for the signed-in investor app (/app). The same five items are
 * the bottom tab bar on phones and the side nav on desktop.
 */

export type AppNavItem = { label: string; href: string; icon: IconName };

export const APP_HOME = "/app";

export const appNav: AppNavItem[] = [
  { label: "Home", href: APP_HOME, icon: "home" },
  { label: "Explore", href: "/app/explore", icon: "compass" },
  { label: "Portfolio", href: "/app/portfolio", icon: "chart" },
  { label: "Wallet", href: "/app/wallet", icon: "wallet" },
  { label: "Account", href: "/app/account", icon: "user" },
];

/** Extra items shown only in the desktop side nav. */
export const appSecondaryNav: AppNavItem[] = [
  { label: "Watchlist", href: "/app/watchlist", icon: "bookmark" },
  { label: "Notifications", href: "/app/notifications", icon: "bell" },
];

/** Home is current only on /app itself; every other item also covers its sub-pages. */
export function isAppNavActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === APP_HOME) return pathname === APP_HOME;
  return pathname === href || pathname.startsWith(`${href}/`);
}

const titles: Array<[prefix: string, title: string]> = [
  ["/app/explore", "Explore"],
  ["/app/products", "Product"],
  ["/app/companies", "Company"],
  ["/app/portfolio", "Portfolio"],
  ["/app/wallet/deposit", "Deposit"],
  ["/app/wallet/withdraw", "Withdraw"],
  ["/app/wallet/history", "History"],
  ["/app/wallet/addresses", "Withdrawal addresses"],
  ["/app/wallet", "Wallet"],
  ["/app/watchlist", "Watchlist"],
  ["/app/notifications", "Notifications"],
  ["/app/account/identity", "Identity check"],
  ["/app/account/security", "Security"],
  ["/app/account/statements", "Statements"],
  ["/app/account/notifications", "Email notifications"],
  ["/app/account", "Account"],
];

/**
 * Screens that hide the bottom tabs on phones: one-task flows whose own action
 * bar takes the bottom of the screen (detail and step screens).
 */
const fullScreenSections = [
  "/app/account/identity",
  "/app/products",
  "/app/companies",
  "/app/wallet/deposit",
  "/app/wallet/withdraw",
  "/app/wallet/addresses/new",
];

const inSection = (pathname: string, section: string) => pathname === section || pathname.startsWith(`${section}/`);

export function showsTabBar(pathname: string | null): boolean {
  if (!pathname) return true;
  return !fullScreenSections.some((section) => inSection(pathname, section));
}

/**
 * The KYC banner points to the identity check, so it isn't shown on the
 * identity check itself, or on Home, which has its own "Verify your identity" card.
 */
export function showsKycBanner(pathname: string | null): boolean {
  return !pathname || (pathname !== APP_HOME && !inSection(pathname, "/app/account/identity"));
}

/** The title in the top bar for a path. */
export function appTitleFor(pathname: string | null): string {
  if (!pathname || pathname === APP_HOME) return "Home";
  if (/^\/app\/products\/[^/]+\/invest$/.test(pathname)) return "Invest";
  if (/^\/app\/portfolio\/[^/]+$/.test(pathname)) return "Investment";
  const match = titles.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  return match ? match[1] : "Home";
}

/**
 * Where to send a signed-out visitor: the sign-in page, remembering the page
 * they wanted. Only same-site paths are kept, so the link can't be turned into
 * a redirect to another website.
 */
export function signInPathFor(pathname: string, search = ""): string {
  const target = `${pathname}${search}`;
  const safe = target.startsWith("/") && !target.startsWith("//") ? target : APP_HOME;
  return `/login?redirect=${encodeURIComponent(safe)}`;
}
