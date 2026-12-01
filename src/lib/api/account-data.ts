import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { read } from "@/lib/api/browse-data";
import { deviceList, notificationPage, notificationSettings, statementList } from "@/lib/api/schemas/notifications";
import type { SignedInDevice, Statement } from "@/types/account";
import type { Page } from "@/types/browse";
import type { AppNotification, NotificationSettings } from "@/types/notifications";

/**
 * Step 7 reads (docs/backend-docs/08-notifications-account.md). Server-only:
 * the Notifications and Account pages call these, and the server actions
 * reuse them. Every answer is checked against its decoder; there is no sample data.
 */

/** 51. GET /notifications */
export const getNotifications = cache(
  (cursor?: string): Promise<ApiResult<Page<AppNotification>>> =>
    read(`/notifications${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`, notificationPage),
);

/** 53. GET /me/notification-settings */
export const getNotificationSettings = cache(
  (): Promise<ApiResult<NotificationSettings>> => read("/me/notification-settings", notificationSettings),
);

/** 54. GET /statements */
export const getStatements = cache((): Promise<ApiResult<Statement[]>> => read("/statements", statementList));

/** 56. GET /me/devices */
export const getDevices = cache((): Promise<ApiResult<SignedInDevice[]>> => read("/me/devices", deviceList));
