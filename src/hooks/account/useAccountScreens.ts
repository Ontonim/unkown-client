"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  useChangePassword,
  useConfirmTwoFactorChange,
  useRemoveDevice,
  useSaveNotificationSettings,
  useStartTwoFactorChange,
  useStatementLink,
} from "@/hooks/account/useAccount";
import { describeUserAgent, isReturnSlug, isUnnamedDevice, KYC_RETURN_KEY, sortDevices } from "@/lib/account/account";
import { passwordRules } from "@/lib/utils/validation";
import type { SignedInDevice } from "@/types/account";
import type { EmailGroup, NotificationSettings } from "@/types/notifications";

/**
 * State for the Account screens (docs/investor-app-plan.md, Account and flow
 * F12). The components in src/components/account only render what these return.
 */

/** Errors where nobody knows whether the change went through. */
const UNSURE = new Set(["network_error", "timeout", "server_error", "unexpected_response", "contract_mismatch"]);

/* ----------------------------------------------------------------------------
 * Notification settings
 * ------------------------------------------------------------------------- */

/**
 * The email switches. Each one saves as soon as it is flipped, and moves back
 * if the API says no. "Saved" shows for the last change that went through.
 */
export function useNotificationSettingsForm(initial: NotificationSettings) {
  const { save } = useSaveNotificationSettings();
  const [settings, setSettings] = useState(initial);
  const [saving, setSaving] = useState<EmailGroup | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle(group: EmailGroup) {
    const before = settings;
    const next: NotificationSettings = { email: { ...settings.email, [group]: !settings.email[group] } };
    setSettings(next);
    setSaving(group);
    setSaved(false);
    setError(null);
    const res = await save(next);
    setSaving(null);
    if (!res.ok) {
      setSettings(before);
      return setError(UNSURE.has(res.error.code) ? "We couldn't save that. Try again." : res.error.message);
    }
    setSettings(res.data);
    setSaved(true);
  }

  return { settings, saving, saved, error, toggle };
}

/* ----------------------------------------------------------------------------
 * Statements
 * ------------------------------------------------------------------------- */

/** Download asks for a short-lived link, then opens the PDF. */
export function useStatementDownload() {
  const { getLink } = useStatementLink();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function download(id: string) {
    setBusyId(id);
    setError(null);
    const res = await getLink(id);
    setBusyId(null);
    if (!res.ok) return setError(res.error.message);
    window.location.assign(res.data.url);
  }

  return { busyId, error, download };
}

/* ----------------------------------------------------------------------------
 * Signed-in devices
 * ------------------------------------------------------------------------- */

/** The devices list, and the one waiting for "Sign out" to be confirmed. */
/** The user agent never changes while the page is open: nothing to subscribe to. */
const noSubscribe = () => () => {};

export function useDeviceList(initial: SignedInDevice[]) {
  const { remove, pending } = useRemoveDevice();
  const [devices, setDevices] = useState(() => sortDevices(initial));
  const [removing, setRemoving] = useState<SignedInDevice | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The API sometimes can't name the device making the request; the browser can.
  // Read on the client only (the server has no browser to describe): null on the server, then the name.
  const thisDevice = useSyncExternalStore(
    noSubscribe,
    () => describeUserAgent(navigator.userAgent),
    () => null,
  );
  const named = devices.map((d) => (d.current && isUnnamedDevice(d.name) && thisDevice ? { ...d, name: thisDevice } : d));

  async function confirmRemove() {
    if (!removing) return;
    setError(null);
    const res = await remove(removing.id);
    if (!res.ok && res.error.code !== "not_found") return setError(res.error.message);
    // Already gone counts as done.
    setDevices((prev) => prev.filter((d) => d.id !== removing.id));
    setRemoving(null);
  }

  return {
    devices: named,
    removing,
    pending,
    error,
    askRemove: (d: SignedInDevice) => {
      setError(null);
      setRemoving(d);
    },
    keep: () => setRemoving(null),
    confirmRemove,
  };
}

/* ----------------------------------------------------------------------------
 * Two-step sign-in
 * ------------------------------------------------------------------------- */

/**
 * Turning two-step sign-in on or off. Both ask for a fresh SMS code (flow
 * F12: "turn off 2FA always asks for a fresh code").
 */
export function useTwoFactor(initialEnabled: boolean) {
  const router = useRouter();
  const { start, pending: starting } = useStartTwoFactorChange();
  const { confirm, pending: confirming } = useConfirmTwoFactorChange();
  const [enabled, setEnabled] = useState(initialEnabled);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function begin() {
    setError(null);
    setDone(null);
    const res = await start(!enabled);
    if (!res.ok) return setError(res.error.message);
    setCodeError(null);
    setPendingId(res.data.id);
  }

  async function submitCode(code: string) {
    if (!pendingId) return;
    setCodeError(null);
    const res = await confirm(pendingId, code);
    if (!res.ok) return setCodeError(res.error.message);
    setEnabled(res.data.twoFactorEnabled);
    setPendingId(null);
    setDone(res.data.twoFactorEnabled ? "Two-step sign-in is on. You'll need a code each time you sign in." : "Two-step sign-in is off.");
    router.refresh();
  }

  return {
    enabled,
    askingCode: pendingId !== null,
    pendingId,
    busy: starting || confirming,
    error,
    codeError,
    done,
    begin,
    submitCode,
    cancel: () => setPendingId(null),
  };
}

/* ----------------------------------------------------------------------------
 * Change password
 * ------------------------------------------------------------------------- */

export function usePasswordForm() {
  const { change, pending } = useChangePassword();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [show, setShow] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setDone(false);
    const local: Record<string, string> = {};
    if (!current) local.currentPassword = "Enter your current password.";
    if (!passwordRules(next).every((r) => r.ok)) local.newPassword = "Choose a password that meets all three rules.";
    else if (next === current) local.newPassword = "Choose a password you haven't used here before.";
    setFields(local);
    if (Object.keys(local).length) return;

    const res = await change(current, next);
    if (!res.ok) {
      setFields(res.error.fields ?? {});
      return setError(res.error.fields ? null : res.error.message);
    }
    setCurrent("");
    setNext("");
    setDone(true);
  }

  return {
    current,
    setCurrent,
    next,
    setNext,
    show,
    toggleShow: () => setShow((s) => !s),
    rules: passwordRules(next),
    fields,
    error,
    done,
    pending,
    submit,
  };
}

/* ----------------------------------------------------------------------------
 * The way back after the identity check (flow F2)
 * ------------------------------------------------------------------------- */

/** Remembers the product the investor wanted when they opened the identity check from it. */
export function useRememberKycProduct(slug: string | null) {
  useEffect(() => {
    if (!isReturnSlug(slug)) return;
    try {
      localStorage.setItem(KYC_RETURN_KEY, slug);
    } catch {
      // Private mode or storage full: the approval then opens Explore instead.
    }
  }, [slug]);
}
