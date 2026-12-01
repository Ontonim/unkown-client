"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLoadNotifications, useMarkRead } from "@/hooks/notifications/useNotifications";
import { useNow } from "@/hooks/shared/useNow";
import { groupByDay, notificationHref } from "@/lib/notifications/notifications";
import type { Page } from "@/types/browse";
import type { AppNotification } from "@/types/notifications";

/**
 * The Notifications screen (flow F11): the list grouped by day with Show more,
 * "Mark all as read", and opening one, which marks it read and goes to the
 * screen that explains it. The bell's count follows (router.refresh).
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
  const groups = groupByDay(items, new Date(now ?? Date.parse(serverNow)));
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

  return { items, groups, unread, cursor, error, pending, marking, more, markAllRead, open };
}
