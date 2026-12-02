"use client";

import { loadLatestNotifications, loadNotifications, markNotificationsRead } from "@/actions/notifications/notifications";
import { useServerAction } from "@/hooks/shared/useServerAction";

/** The Notifications screen's API calls (docs/backend-docs/08-notifications-account.md, endpoints 51 and 52). */

export function useLoadNotifications() {
  const { run, pending } = useServerAction(loadNotifications);
  return { load: run, pending };
}

export function useMarkRead() {
  const { run, pending } = useServerAction(markNotificationsRead);
  return { markRead: run, pending };
}

export function useLatestNotifications() {
  const { run, pending } = useServerAction(loadLatestNotifications);
  return { loadLatest: run, pending };
}
