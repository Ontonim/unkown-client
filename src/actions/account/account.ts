"use server";

import { universalApi, type ApiResult } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import { errors, invalid } from "@/lib/api/errors";
import { pendingConfirmation } from "@/lib/api/schemas/wallet";
import { notificationSettings, statementDownload, twoFactorState } from "@/lib/api/schemas/notifications";
import { isFilled, isOtp, isStrongPassword } from "@/lib/utils/validation";
import type { StatementDownload, TwoFactorState } from "@/types/account";
import type { NotificationSettings } from "@/types/notifications";
import type { ActionResult } from "@/types/shared";
import type { PendingConfirmation } from "@/types/wallet";

/**
 * Account settings: endpoints 53 and 55 to 58
 * (docs/backend-docs/08-notifications-account.md). Each action re-checks its
 * input, because server actions are public endpoints.
 */

/** Plain-English messages for the account error codes. */
const messages: Record<string, string> = {
  wrong_password: "That isn't your current password.",
  invalid_otp: "That code isn't right. Check the text message and try again.",
  otp_invalid: "That code isn't right. Check the text message and try again.",
  otp_expired: "That code has expired. Go back and start again to get a new one.",
  current_device: "This is the device you're using. Use Sign out to leave it.",
};

function toAction<T>(res: ApiResult<T>): ActionResult<T> {
  if (res.ok) return { ok: true, data: res.data };
  const message = messages[res.error.code];
  const fields = res.error.code === "wrong_password" ? { ...res.error.fields, currentPassword: message } : res.error.fields;
  return { ok: false, error: { ...res.error, ...(message ? { message } : {}), ...(fields ? { fields } : {}) } };
}

const bad = (field: string, message: string) => ({ ok: false as const, error: invalid({ [field]: message }) });
const notConfigured = () => ({ ok: false as const, error: errors.notConfigured() });
const isId = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(v);

const GROUPS = ["investments", "wallet", "watchlist", "companyUpdates"] as const;

/** 53. Saves which emails the investor wants. Answers what was saved. */
export async function saveNotificationSettings(settings: NotificationSettings): Promise<ActionResult<NotificationSettings>> {
  const email = settings?.email;
  if (!email || !GROUPS.every((g) => typeof email[g] === "boolean")) return bad("email", "Something went wrong on this page. Refresh it and try again.");
  if (!isApiConfigured()) return notConfigured();
  const data = { email: Object.fromEntries(GROUPS.map((g) => [g, email[g]])) };
  const res = await universalApi({ endpoint: "/me/notification-settings", method: "PUT", data });
  return toAction(checked(res, notificationSettings, "PUT /me/notification-settings"));
}

/** 55. A short-lived link to a statement's PDF. */
export async function getStatementLink(id: string): Promise<ActionResult<StatementDownload>> {
  if (!isId(id)) return bad("id", "This statement can't be found.");
  if (!isApiConfigured()) return notConfigured();
  const res = await universalApi({ endpoint: `/statements/${encodeURIComponent(id)}/download` });
  return toAction(checked(res, statementDownload, "GET /statements/{id}/download"));
}

/** 56. Signs a device out of the account. */
export async function removeDevice(id: string): Promise<ActionResult<null>> {
  if (!isId(id)) return bad("id", "This device can't be found.");
  if (!isApiConfigured()) return notConfigured();
  const res = await universalApi<null>({ endpoint: `/me/devices/${encodeURIComponent(id)}`, method: "DELETE" });
  return res.ok ? { ok: true, data: null } : toAction(res);
}

/** 57. Starts turning two-step sign-in on or off; the API sends an SMS code to confirm it. */
export async function startTwoFactorChange(turnOn: boolean): Promise<ActionResult<PendingConfirmation>> {
  if (typeof turnOn !== "boolean") return bad("twoFactor", "Something went wrong on this page. Refresh it and try again.");
  if (!isApiConfigured()) return notConfigured();
  const endpoint = turnOn ? "/me/2fa/setup" : "/me/2fa/disable";
  return toAction(checked(await universalApi({ endpoint, method: "POST" }), pendingConfirmation, `POST ${endpoint}`));
}

/** 57. Confirms the change with the SMS code. */
export async function confirmTwoFactorChange(id: string, code: string): Promise<ActionResult<TwoFactorState>> {
  if (!isId(id)) return bad("code", "Start again.");
  if (!isOtp(code)) return bad("code", "Enter the 6-digit code from the text message.");
  if (!isApiConfigured()) return notConfigured();
  const res = await universalApi({ endpoint: "/me/2fa/confirm", method: "POST", data: { id, code } });
  return toAction(checked(res, twoFactorState, "POST /me/2fa/confirm"));
}

/** 58. Changes the password. The session on this device stays signed in. */
export async function changePassword(currentPassword: string, newPassword: string): Promise<ActionResult<null>> {
  if (!isFilled(currentPassword)) return bad("currentPassword", "Enter your current password.");
  if (!isStrongPassword(newPassword)) return bad("newPassword", "Choose a stronger password that meets all three rules.");
  if (newPassword === currentPassword) return bad("newPassword", "Choose a password you haven't used here before.");
  if (!isApiConfigured()) return notConfigured();
  const res = await universalApi<null>({ endpoint: "/me/password", method: "PUT", data: { currentPassword, newPassword } });
  return res.ok ? { ok: true, data: null } : toAction(res);
}
