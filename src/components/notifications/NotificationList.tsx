"use client";

import { useNotificationList } from "@/hooks/notifications/useNotificationScreens";
import { notificationHref, notificationIcon, timeOfDay } from "@/lib/notifications/notifications";
import type { Page } from "@/types/browse";
import type { AppNotification } from "@/types/notifications";
import { ButtonLink, EmptyState, FormError, Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

function Row({ n, onOpen }: { n: AppNotification; onOpen: () => void }) {
  const unread = n.readAt === null;
  const opens = notificationHref(n) !== null;
  const inner = (
    <>
      <span className={cn("mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl", unread ? "bg-pine-50 text-pine-900" : "bg-sand-100 text-ink-500")}>
        <Icon name={notificationIcon[n.type]} className="size-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-[15px]", unread ? "font-semibold text-ink-900" : "text-ink-700")}>
          {unread && <span className="sr-only">Unread: </span>}
          {n.title}
        </span>
        {n.body && <span className="mt-0.5 block text-sm text-ink-500">{n.body}</span>}
        <span className="tabular mt-1 block text-xs text-ink-500">{timeOfDay(n.createdAt)}</span>
      </span>
      {unread && <span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full bg-pine-700" />}
      {opens && <Icon name="chevronRight" className="mt-2 size-4 shrink-0 text-ink-500" />}
    </>
  );
  const box = "flex w-full items-start gap-3 px-4 py-3.5 text-left";
  return (
    <li>
      {opens || unread ? (
        <button type="button" onClick={onOpen} className={cn(box, "min-h-16 hover:bg-sand-50")}>
          {inner}
        </button>
      ) : (
        <div className={box}>{inner}</div>
      )}
    </li>
  );
}

/**
 * Notifications (flow F11): grouped by day, unread in bold with a dot, each
 * opening the screen that explains it. "Mark all as read" when any are unread.
 */
export function NotificationList({ initial, serverNow }: { initial: Page<AppNotification>; serverNow: string }) {
  const { items, groups, unread, cursor, error, pending, marking, more, markAllRead, open } = useNotificationList(initial, serverNow);

  if (items.length === 0) {
    return (
      <EmptyState icon="bell" title="No notifications yet" className="rounded-2xl border border-sand-200" action={<ButtonLink href="/app/explore">Explore products</ButtonLink>}>
        Payouts, deposits, withdrawals and updates from companies show here.
      </EmptyState>
    );
  }

  return (
    <div className="space-y-5">
      {unread > 0 && (
        <div className="flex min-h-11 items-center justify-end">
          <button
            type="button"
            onClick={() => void markAllRead()}
            disabled={marking}
            className="inline-flex h-11 items-center rounded-full px-3 text-sm font-semibold text-pine-700 hover:bg-pine-50 disabled:opacity-70"
          >
            {marking ? "Marking…" : "Mark all as read"}
          </button>
        </div>
      )}

      {error && <FormError>{error}</FormError>}

      {groups.map((g, i) => (
        <section key={g.label} aria-labelledby={`day-${i}`}>
          <h2 id={`day-${i}`} className="mb-2 text-xs font-semibold tracking-wide text-ink-500 uppercase">
            {g.label}
          </h2>
          <ul className="divide-y divide-sand-200 overflow-hidden rounded-2xl border border-sand-200">
            {g.items.map((n) => (
              <Row key={n.id} n={n} onOpen={() => open(n)} />
            ))}
          </ul>
        </section>
      ))}

      {cursor && (
        <button
          type="button"
          onClick={() => void more()}
          disabled={pending}
          className="h-11 w-full rounded-full border border-ink-900/20 text-sm font-semibold text-ink-900 hover:border-ink-900 disabled:opacity-70"
        >
          {pending ? "Loading…" : "Show more"}
        </button>
      )}
    </div>
  );
}
