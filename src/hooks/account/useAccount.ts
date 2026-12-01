"use client";

import {
  changePassword,
  confirmTwoFactorChange,
  getStatementLink,
  removeDevice,
  saveNotificationSettings,
  startTwoFactorChange,
} from "@/actions/account/account";
import { useServerAction } from "@/hooks/shared/useServerAction";

/** The Account screens' API calls (docs/backend-docs/08-notifications-account.md, endpoints 53 and 55 to 58). */

export function useSaveNotificationSettings() {
  const { run, pending } = useServerAction(saveNotificationSettings);
  return { save: run, pending };
}

export function useStatementLink() {
  const { run, pending } = useServerAction(getStatementLink);
  return { getLink: run, pending };
}

export function useRemoveDevice() {
  const { run, pending } = useServerAction(removeDevice);
  return { remove: run, pending };
}

export function useStartTwoFactorChange() {
  const { run, pending } = useServerAction(startTwoFactorChange);
  return { start: run, pending };
}

export function useConfirmTwoFactorChange() {
  const { run, pending } = useServerAction(confirmTwoFactorChange);
  return { confirm: run, pending };
}

export function useChangePassword() {
  const { run, pending } = useServerAction(changePassword);
  return { change: run, pending };
}
