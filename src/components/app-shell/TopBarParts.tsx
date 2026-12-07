import Link from "next/link";
import { BalanceAmount } from "./BalanceAmount";
import { getUnreadCount, getViewer, getWalletSummary } from "@/lib/api/investor-data";
import { Icon, Skeleton } from "@/components/ui";
import { AccountMenu, NotificationMenu } from "./TopBarMenus";

/*
 * The data-driven parts of the top bar. Each reads the API on its own and
 * sits in its own Suspense boundary, so a slow wallet never holds up the bell
 * and a failed read only empties its own part.
 */

// A light chip, so it doesn't compete with the current tab's solid navy pill next to it.
const chipClass =
  "inline-flex h-11 items-center gap-2 rounded-full bg-navy-50 px-3.5 text-sm font-semibold text-ink-900 transition-colors hover:bg-navy-100 [&_svg]:text-green-700";

/** The bell: its unread count comes from the API; the panel itself loads when opened. */
export async function NotificationBell() {
  const viewer = await getViewer();
  if (viewer.state !== "signed_in") return <NotificationMenu unread={null} />;
  const res = await getUnreadCount();
  return <NotificationMenu unread={res.ok ? res.data.count : null} />;
}

/** The avatar and its menu (desktop). Phones reach Account from the bottom tabs. */
export async function AccountMenuSlot() {
  const viewer = await getViewer();
  if (viewer.state !== "signed_in") return null;
  const u = viewer.user;
  return <AccountMenu username={u.username} publicId={u.publicId ?? null} kycStatus={u.kycStatus} />;
}

/** The available balance; opens the Wallet from any screen. */
export async function BalanceChip() {
  const viewer = await getViewer();
  const res = viewer.state === "signed_in" ? await getWalletSummary() : null;

  if (!res?.ok) {
    return (
      <Link href="/app/wallet" className={chipClass}>
        <Icon name="wallet" className="size-4" />
        Wallet
      </Link>
    );
  }
  return (
    <Link href="/app/wallet" className={chipClass}>
      <Icon name="wallet" className="size-4" />
      <span className="sr-only sm:not-sr-only sm:text-xs sm:font-medium sm:text-ink-500">Available</span>
      <BalanceAmount cents={res.data.availableCents} currency={res.data.currency} />
    </Link>
  );
}

export function BalanceChipSkeleton() {
  return <Skeleton className="h-11 w-28 rounded-full" />;
}
