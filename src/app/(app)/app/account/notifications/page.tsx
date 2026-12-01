import type { Metadata } from "next";
import { Suspense } from "react";
import { getNotificationSettings } from "@/lib/api/account-data";
import { AppPage } from "@/components/app-shell/AppShell";
import { BackLink } from "@/components/app-shell/BackLink";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { NotificationSettingsForm } from "@/components/account/NotificationSettingsForm";
import { ErrorState, Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Email notifications · Account" };

export default function NotificationSettingsPage() {
  return (
    <AppPage>
      <BackLink fallback="/app/account" label="Account" />
      <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink-900">Email notifications</h1>
      <div className="mt-4 max-w-xl">
        <Suspense fallback={<Skeleton className="h-72 w-full rounded-2xl" />}>
          <SignedIn path="/app/account/notifications">{() => <SettingsData />}</SignedIn>
        </Suspense>
      </div>
    </AppPage>
  );
}

async function SettingsData() {
  const res = await getNotificationSettings();
  if (!res.ok) return <ErrorState title="Your settings didn't load" message={res.error.message} className="rounded-2xl border border-sand-200" />;
  return <NotificationSettingsForm initial={res.data} />;
}
