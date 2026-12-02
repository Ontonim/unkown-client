"use server";

import { universalApi, type ApiResult } from "@/actions/universal-api";
import { getNotifications } from "@/lib/api/account-data";
import { isApiConfigured } from "@/lib/api/config";
import { errors, invalid } from "@/lib/api/errors";
import type { Page } from "@/types/browse";
import type { AppNotification } from "@/types/notifications";
import type { ActionResult } from "@/types/shared";

/**
 * Notifications after the screen has loaded: endpoints 51 and 52
 * (docs/backend-docs/08-notifications-account.md). Each action re-checks its
 * input, because server actions are public endpoints.
 */

const toAction = <T>(res: ApiResult<T>): ActionResult<T> => (res.ok ? { ok: true, data: res.data } : { ok: false, error: res.error });

const isCursor = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 500;
const isId = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(v);

/** 51. The next page of notifications. */
export async function loadNotifications(cursor: string): Promise<ActionResult<Page<AppNotification>>> {
  if (!isCursor(cursor)) return { ok: false, error: invalid({ cursor: "Missing page." }) };
  return toAction(await getNotifications(cursor));
}

/** 52. Marks some notifications as read, or all of them. */
export async function markNotificationsRead(which: string[] | "all"): Promise<ActionResult<null>> {
  if (which !== "all" && (!Array.isArray(which) || which.length === 0 || which.length > 100 || !which.every(isId))) {
    return { ok: false, error: invalid({ ids: "Nothing to mark as read." }) };
  }
  if (!isApiConfigured()) return { ok: false, error: errors.notConfigured() };
  const res = await universalApi<null>({
    endpoint: "/notifications/read",
    method: "POST",
    data: which === "all" ? { all: true } : { ids: which },
  });
  return res.ok ? { ok: true, data: null } : { ok: false, error: res.error };
}

/** 51. The newest page of notifications, for the bell's panel (opened from any screen). */
export async function loadLatestNotifications(): Promise<ActionResult<Page<AppNotification>>> {
  return toAction(await getNotifications());
}
