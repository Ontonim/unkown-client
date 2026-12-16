"use client";

import { useNotificationList } from "@/hooks/notifications/useNotificationScreens";
import { NOTIFICATION_FILTERS, timeOfDay } from "@/lib/notifications/notifications";
import type { Page } from "@/types/browse";
import type { AppNotification } from "@/types/notifications";
import { ButtonLink, EmptyState, FormError } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { NotificationRow } from "./NotificationRow";

/**
 * Notifications (flow F11): a filter (All, Money, Investments, Account), then
 * the list grouped by day, unread on a tint with a dot, each opening the
 * screen that explains it. "Mark all as read" when any are unread.
 */
export function NotificationList({ initial, serverNow }: { initial: Page<AppNotification>; serverNow: string }) {
  const { items, groups, unread, cursor, error, pending, marking, more, markAllRead, open, filter, setFilter } = useNotificationList(initial, serverNow);

  if (items.length === 0) {
    return (
      <EmptyState icon="bell" title="No notifications yet" className="rounded-2xl border border-sand-200" action={<ButtonLink href="/app/explore">Explore products</ButtonLink>}>
        Payouts, deposits, withdrawals and updates from companies show here.
      </EmptyState>
    );
  }

  const empty = NOTIFICATION_FILTERS.find((f) => f.id === filter)?.empty ?? "notifications";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Show" className="-mx-4 flex overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
          <div className="flex gap-1 rounded-full bg-sand-100 p-1">
            {NOTIFICATION_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={f.id === filter}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-[13px] font-semibold whitespace-nowrap transition-colors",
                  f.id === filter ? "bg-white text-ink-900 shadow-sm" : "text-ink-500 hover:text-ink-900",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        {unread > 0 && (
          <button
            type="button"
            onClick={() => void markAllRead()}
            disabled={marking}
            className="-mr-3 ml-auto inline-flex h-11 items-center rounded-full px-3 text-sm font-semibold text-navy-700 hover:bg-navy-50 disabled:opacity-70"
          >
            {marking ? "Marking…" : "Mark all as read"}
          </button>
        )}
      </div>

      {error && <FormError>{error}</FormError>}

      {groups.length === 0 ? (
        <p className="rounded-2xl bg-sand-50 px-4 py-3 text-sm text-ink-700">
          No {empty} yet{cursor ? " in the ones loaded. Show more to look further back." : "."}
        </p>
      ) : (
        groups.map((g, i) => (
          <section key={g.label} aria-labelledby={`day-${i}`}>
            <h2 id={`day-${i}`} className="mb-2 px-1 text-[13px] font-semibold text-ink-500">
              {g.label}
            </h2>
            <ul className="divide-y divide-sand-200 overflow-hidden rounded-2xl border border-sand-200">
              {g.items.map((n) => (
                <NotificationRow key={n.id} n={n} when={timeOfDay(n.createdAt)} onOpen={() => open(n)} />
              ))}
            </ul>
          </section>
        ))
      )}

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
