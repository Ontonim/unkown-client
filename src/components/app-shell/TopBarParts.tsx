import Link from "next/link";
import { getUnreadCount, getViewer, getWalletSummary } from "@/lib/api/investor-data";
import { formatCents } from "@/lib/utils/format";
import { Icon, Skeleton } from "@/components/ui";

/*
 * The data-driven parts of the top bar. Each reads the API on its own and
 * sits in its own Suspense boundary, so a slow wallet never holds up the bell
 * and a failed read only empties its own part.
 */

const chipClass =
  "inline-flex h-11 items-center gap-2 rounded-full border border-sand-200 px-3.5 text-sm font-semibold text-ink-900 transition-colors hover:border-ink-900/30";

/** The bell, with a dot showing how many notifications are unread. */
export function NotificationBellLink({ unread }: { unread: number | null }) {
  const label = unread ? `Notifications, ${unread} unread` : "Notifications";
  return (
    <Link
      href="/app/notifications"
      aria-label={label}
      className="relative flex size-11 items-center justify-center rounded-full text-ink-900 transition-colors hover:bg-sand-50"
    >
      <Icon name="bell" className="size-6" />
      {unread ? (
        <span className="tabular absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-pine-900 px-1 text-[10px] font-semibold text-white">
          {unread > 9 ? "9+" : unread}
        </span>
      ) : null}
    </Link>
  );
}

export async function NotificationBell() {
  const viewer = await getViewer();
  if (viewer.state !== "signed_in") return <NotificationBellLink unread={null} />;
  const res = await getUnreadCount();
  return <NotificationBellLink unread={res.ok ? res.data.count : null} />;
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
      <span className="sr-only">Available balance</span>
      <span className="tabular">{formatCents(res.data.availableCents, res.data.currency)}</span>
    </Link>
  );
}

export function BalanceChipSkeleton() {
  return <Skeleton className="h-11 w-28 rounded-full" />;
}
