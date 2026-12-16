import type { IconName } from "@/components/ui/Icon";

/**
 * Navigation for the signed-in investor app (/app). Phones get these five as
 * bottom tabs; desktop gets links in the top bar (no side nav: this is an
 * investor's app, not a back-office dashboard).
 */

export type AppNavItem = { label: string; href: string; icon: IconName };

export const APP_HOME = "/app";
export const APP_ACCOUNT = "/app/account";

export const appNav: AppNavItem[] = [
  { label: "Home", href: APP_HOME, icon: "home" },
  { label: "Explore", href: "/app/explore", icon: "compass" },
  { label: "Portfolio", href: "/app/portfolio", icon: "chart" },
  { label: "Wallet", href: "/app/wallet", icon: "wallet" },
  { label: "Account", href: APP_ACCOUNT, icon: "user" },
];

/**
 * Desktop (lg and up): the links in the top bar. Account moves to the avatar
 * button on the right and Notifications to the bell, so they are not here;
 * Watchlist and Team, which have no tab on phones, are.
 */
export const appTopNav: AppNavItem[] = [
  ...appNav.filter((item) => item.href !== APP_ACCOUNT),
  { label: "Watchlist", href: "/app/watchlist", icon: "bookmark" },
  { label: "Team", href: "/app/teams", icon: "users" },
];

/** Home is current only on /app itself; every other item also covers its sub-pages. */
export function isAppNavActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === APP_HOME) return pathname === APP_HOME;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Account → Help and guides: the investor guides and support, inside the app. */
export const HELP_PATH = "/app/account/help";

const titles: Array<[prefix: string, title: string]> = [
  ["/app/explore", "Explore"],
  ["/app/products", "Product"],
  ["/app/companies", "Company"],
  ["/app/portfolio", "Portfolio"],
  ["/app/wallet/deposit", "Deposit"],
  ["/app/wallet/withdraw", "Withdraw"],
  ["/app/wallet/history", "History"],
  // Short: the phone top bar has room for about 14 characters beside the bell and balance.
  ["/app/wallet/addresses", "Addresses"],
  ["/app/wallet", "Wallet"],
  ["/app/watchlist", "Watchlist"],
  ["/app/teams/new", "New team"],
  ["/app/teams", "Team"],
  ["/app/notifications", "Notifications"],
  ["/app/account/identity", "Identity"],
  ["/app/account/security", "Security"],
  ["/app/account/statements", "Statements"],
  ["/app/account/notifications", "Emails"],
  [HELP_PATH, "Help"],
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
