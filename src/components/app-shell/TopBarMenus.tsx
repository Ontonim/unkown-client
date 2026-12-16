"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useId, type ReactNode } from "react";
import { useSignOut } from "@/hooks/auth/useSignOut";
import { useBellPanel } from "@/hooks/notifications/useNotificationScreens";
import { usePopover } from "@/hooks/ui/useUi";
import { IDENTITY_PATH } from "@/lib/kyc/steps";
import { HELP_PATH } from "@/lib/navigation/app";
import { NOTIFICATIONS_PATH, SECURITY_PATH, whenText } from "@/lib/notifications/notifications";
import { initialsOf } from "@/lib/browse/format";
import type { KycStatus } from "@/types/auth";
import { Icon, Skeleton, type IconName } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { NotificationRow } from "@/components/notifications/NotificationRow";

/**
 * Menus that drop from the top bar instead of leaving the screen: the account
 * menu on the avatar and, on desktop, the notifications panel on the bell. A
 * panel hangs from its button; on phones the account menu spans the width under the bar.
 */
const panelClass =
  "fixed inset-x-2 top-[4.5rem] z-50 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-2xl border border-sand-200 bg-white shadow-lift sm:absolute sm:inset-x-auto sm:top-[calc(100%+0.5rem)] sm:right-0";

/* ---------------------------------------------------------------- account */

const kycText: Record<KycStatus, { label: string; tone: string }> = {
  not_started: { label: "Not started", tone: "text-caution-700" },
  pending: { label: "Being checked", tone: "text-ink-500" },
  approved: { label: "Verified", tone: "text-success-700" },
  rejected: { label: "Not verified", tone: "text-danger-700" },
};

function MenuLink({ href, icon, children, aside, onClick }: { href: string; icon: IconName; children: ReactNode; aside?: ReactNode; onClick: () => void }) {
  return (
    <li role="none">
      <Link role="menuitem" href={href} onClick={onClick} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-ink-900 transition-colors hover:bg-navy-50 focus-visible:bg-navy-50">
        <Icon name={icon} className="size-[18px] shrink-0 text-navy-700" />
        <span className="min-w-0 flex-1">{children}</span>
        {aside}
      </Link>
    </li>
  );
}

/** The avatar's menu (desktop): who is signed in, the account pages, and Sign out. */
export function AccountMenu({ username, publicId, kycStatus }: { username: string; publicId: string | null; kycStatus: KycStatus }) {
  const pathname = usePathname();
  const router = useRouter();
  const { open, toggle, close, root, button } = usePopover(pathname);
  const { signOut, pending } = useSignOut();
  const menuId = useId();
  const kyc = kycText[kycStatus];
  const active = pathname?.startsWith("/app/account") ?? false;

  return (
    <div ref={root} className="relative hidden lg:block">
      <button
        ref={button}
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label="Account menu"
        className={cn(
          "label-mono flex size-11 items-center justify-center rounded-full bg-green-700 text-sm text-white transition-shadow hover:ring-4 hover:ring-green-700/30",
          (open || active) && "ring-2 ring-navy-900 ring-offset-2",
        )}
      >
        {initialsOf(username)}
      </button>

      {open && (
        <div id={menuId} className={cn(panelClass, "w-72 p-2")}>
          <div className="px-3 pt-2 pb-3">
            <p className="truncate text-[15px] font-semibold text-ink-900">{username}</p>
            {publicId && <p className="tabular text-xs text-ink-500">Account {publicId}</p>}
          </div>
          <ul role="menu" aria-label="Account" className="border-t border-sand-200 pt-2">
            <MenuLink href="/app/account" icon="user" onClick={close}>
              Account
            </MenuLink>
            <MenuLink href={IDENTITY_PATH} icon="fingerprint" onClick={close} aside={<span className={cn("text-xs font-medium", kyc.tone)}>{kyc.label}</span>}>
              Identity check
            </MenuLink>
            <MenuLink href={SECURITY_PATH} icon="shield" onClick={close}>
              Security
            </MenuLink>
            <MenuLink href="/app/wallet/addresses" icon="wallet" onClick={close}>
              Withdrawal addresses
            </MenuLink>
            <MenuLink href="/app/account/statements" icon="document" onClick={close}>
              Statements
            </MenuLink>
            <MenuLink href="/app/account/notifications" icon="bell" onClick={close}>
              Notification settings
            </MenuLink>
            <MenuLink href={HELP_PATH} icon="quote" onClick={close}>
              Help and guides
            </MenuLink>
          </ul>
          <div className="mt-2 border-t border-sand-200 pt-2">
            <button
              type="button"
              role="menuitem"
              disabled={pending}
              onClick={async () => {
                await signOut();
                close();
                router.push("/login");
                router.refresh();
              }}
              className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-danger-700 transition-colors hover:bg-danger-50 disabled:cursor-wait disabled:opacity-70"
            >
              <Icon name="logout" className="size-[18px]" />
              {pending ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------- notifications */

/** The bell while its count loads: no menu yet, and no hooks (it renders outside the Suspense boundary). */
export function BellPlaceholder() {
  return (
    <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-full text-ink-900">
      <Icon name="bell" className="size-6" />
    </span>
  );
}

/** The unread count on the bell. The bell's label says it in words. */
function BellBadge({ unread }: { unread: number | null }) {
  if (!unread) return null;
  return (
    <span className="tabular absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-green-700 px-1 text-[10px] font-semibold text-white ring-2 ring-white">
      {unread > 9 ? "9+" : unread}
    </span>
  );
}

const bellClass = "relative size-11 items-center justify-center rounded-full text-ink-900 transition-colors hover:bg-sand-100";

/**
 * The bell. On phones and tablets it opens the Notifications screen, like an
 * app; on desktop its panel drops over the current screen with the newest
 * ones and a link to all of them. It isn't shown on the Notifications screen
 * itself, where it would only lead back to the same place.
 */
export function NotificationMenu({ unread }: { unread: number | null }) {
  const pathname = usePathname();
  const { open, toggle, close, root, button, items, error, loading, marking, markAllRead, openNotification, unreadHere, now } = useBellPanel(pathname);
  const panelId = useId();
  const titleId = useId();
  const label = unread ? `Notifications, ${unread} unread` : "Notifications";
  if (pathname === NOTIFICATIONS_PATH) return null;

  return (
    <div ref={root} className="relative">
      <Link href={NOTIFICATIONS_PATH} aria-label={label} className={cn(bellClass, "flex lg:hidden")}>
        <Icon name="bell" className="size-6" />
        <BellBadge unread={unread} />
      </Link>
      <button
        ref={button}
        type="button"
        onClick={() => void toggle()}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={label}
        className={cn(bellClass, "hidden lg:flex", open && "bg-sand-100")}
      >
        <Icon name="bell" className="size-6" />
        <BellBadge unread={unread} />
      </button>

      {open && (
        <div id={panelId} role="dialog" aria-labelledby={titleId} className={cn(panelClass, "sm:w-96")}>
          <div className="flex min-h-14 items-center justify-between gap-3 border-b border-sand-200 pr-2 pl-4">
            <h2 id={titleId} className="text-[15px] font-semibold text-ink-900">
              Notifications
            </h2>
            {unreadHere > 0 && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                disabled={marking}
                className="inline-flex h-11 items-center rounded-full px-3 text-[13px] font-semibold text-navy-700 hover:bg-navy-50 disabled:opacity-70"
              >
                {marking ? "Marking…" : "Mark all as read"}
              </button>
            )}
          </div>

          {error ? (
            <p className="px-4 py-6 text-sm text-ink-500">{error}</p>
          ) : loading || !items || now === null ? (
            <div className="space-y-3 px-4 py-4" aria-label="Loading notifications">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-ink-500">Nothing yet. Payouts, deposits and company updates will show here.</p>
          ) : (
            <ul className="divide-y divide-sand-200">
              {items.map((n) => (
                <NotificationRow key={n.id} n={n} when={whenText(n.createdAt, new Date(now))} onOpen={() => openNotification(n)} clampBody />
              ))}
            </ul>
          )}

          <Link
            href={NOTIFICATIONS_PATH}
            onClick={close}
            className="flex min-h-12 items-center justify-center border-t border-sand-200 px-4 text-sm font-semibold text-navy-700 transition-colors hover:bg-navy-50/60"
          >
            See all notifications
          </Link>
        </div>
      )}
    </div>
  );
}
