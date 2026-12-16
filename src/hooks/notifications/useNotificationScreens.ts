"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLatestNotifications, useLoadNotifications, useMarkRead } from "@/hooks/notifications/useNotifications";
import { useChoice, usePopover } from "@/hooks/ui/useUi";
import { useNow } from "@/hooks/shared/useNow";
import { groupByDay, matchesNotificationFilter, notificationHref, type NotificationFilter } from "@/lib/notifications/notifications";
import type { Page } from "@/types/browse";
import type { AppNotification } from "@/types/notifications";

/**
 * The Notifications screen (flow F11): the list grouped by day with Show more,
 * "Mark all as read", and opening one, which marks it read and goes to the
 * screen that explains it. The bell's count follows (router.refresh). A filter
 * (All, Money, Investments, Account) narrows what is already loaded.
 */
export function useNotificationList(initial: Page<AppNotification>, serverNow: string) {
  const router = useRouter();
  const { load, pending } = useLoadNotifications();
  const { markRead, pending: marking } = useMarkRead();
  const [items, setItems] = useState(initial.data);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [error, setError] = useState<string | null>(null);
  // "Today" and "Yesterday" by the viewer's clock once it is known; the server's until then.
  const now = useNow(60_000);
  const { value: filter, choose: setFilter } = useChoice<NotificationFilter>("all");
  const groups = groupByDay(
    items.filter((n) => matchesNotificationFilter(n, filter)),
    new Date(now ?? Date.parse(serverNow)),
  );
  const unread = items.filter((n) => n.readAt === null).length;

  const markLocal = (ids: string[] | "all") => {
    const at = new Date().toISOString();
    setItems((prev) => prev.map((n) => (n.readAt === null && (ids === "all" || ids.includes(n.id)) ? { ...n, readAt: at } : n)));
  };

  async function more() {
    if (!cursor) return;
    const res = await load(cursor);
    if (!res.ok) return setError(res.error.message);
    setError(null);
    setItems((prev) => [...prev, ...res.data.data]);
    setCursor(res.data.nextCursor);
  }

  async function markAllRead() {
    setError(null);
    const res = await markRead("all");
    if (!res.ok) return setError(res.error.message);
    markLocal("all");
    router.refresh();
  }

  /** Opens a notification. Marking it read doesn't hold up the screen it opens. */
  function open(n: AppNotification) {
    if (n.readAt === null) {
      markLocal([n.id]);
      void markRead([n.id]).then((res) => res.ok && router.refresh());
    }
    const href = notificationHref(n);
    if (href) router.push(href);
  }

  return { items, groups, unread, cursor, error, pending, marking, more, markAllRead, open, filter, setFilter };
}

/**
 * The bell's panel: opens over the current screen, loads the newest
 * notifications the first time it opens (and again on later opens, so it is
 * never stale), and opens one the same way the full list does.
 */
export function useBellPanel(pathname: string | null) {
  const router = useRouter();
  const popover = usePopover(pathname);
  const { loadLatest, pending } = useLatestNotifications();
  const { markRead, pending: marking } = useMarkRead();
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    const opening = !popover.open;
    popover.toggle();
    if (!opening) return;
    const res = await loadLatest();
    if (!res.ok) return setError(res.error.message);
    setError(null);
    setItems(res.data.data.slice(0, 6));
  }

  const markLocal = (ids: string[] | "all") => {
    const at = new Date().toISOString();
    setItems((prev) => prev && prev.map((n) => (n.readAt === null && (ids === "all" || ids.includes(n.id)) ? { ...n, readAt: at } : n)));
  };

  async function markAllRead() {
    const res = await markRead("all");
    if (!res.ok) return setError(res.error.message);
    markLocal("all");
    router.refresh();
  }

  function openNotification(n: AppNotification) {
    if (n.readAt === null) {
      markLocal([n.id]);
      void markRead([n.id]).then((res) => res.ok && router.refresh());
    }
    const href = notificationHref(n);
    popover.close();
    if (href) router.push(href);
  }

  const unreadHere = items ? items.filter((n) => n.readAt === null).length : 0;
  // "Yesterday, 3:17 pm" and "12 min ago" by the viewer's clock (the panel only renders in the browser).
  const now = useNow(60_000);
  return { ...popover, toggle, items, error, loading: pending && items === null, marking, markAllRead, openNotification, unreadHere, now };
}
