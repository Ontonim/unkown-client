"use client";

import { useNotificationSettingsForm } from "@/hooks/account/useAccountScreens";
import { EMAIL_GROUPS } from "@/lib/notifications/notifications";
import type { NotificationSettings } from "@/types/notifications";
import { FormError, Switch } from "@/components/ui";

/**
 * Which emails the investor gets (endpoint 53). Each switch saves on its own.
 * In-app notifications and security emails always go out.
 */
export function NotificationSettingsForm({ initial }: { initial: NotificationSettings }) {
  const { settings, saving, saved, error, toggle } = useNotificationSettingsForm(initial);
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-700">
        Everything also shows under Notifications in the app. Emails about your account&apos;s security, such as a new sign-in, always go out.
      </p>
      {error && <FormError>{error}</FormError>}
      <div className="divide-y divide-sand-200 rounded-2xl border border-sand-200 px-4">
        {EMAIL_GROUPS.map((g) => (
          <div key={g.id} className="py-3">
            <Switch id={`email-${g.id}`} label={g.label} help={g.explain} on={settings.email[g.id]} busy={saving === g.id} onChange={() => void toggle(g.id)} />
          </div>
        ))}
      </div>
      <p className="min-h-5 text-sm text-success-700" role="status">
        {saved ? "Saved." : ""}
      </p>
    </div>
  );
}
