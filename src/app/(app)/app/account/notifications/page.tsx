import type { Metadata } from "next";
import { Suspense } from "react";
import { getNotificationSettings } from "@/lib/api/account-data";
import { AppPage } from "@/components/app-shell/AppShell";
import { AccountNav, PageHeader, TaskLayout } from "@/components/app-shell/PageLayout";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { NotificationSettingsForm } from "@/components/account/NotificationSettingsForm";
import { ErrorState, Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Email notifications · Account" };

export default function NotificationSettingsPage() {
  return (
    <AppPage>
      <PageHeader back={{ href: "/app/account", label: "Account" }} title="Email notifications" />
      <TaskLayout className="mt-4" aside={<AccountNav current="/app/account/notifications" />}>
        <Suspense fallback={<Skeleton className="h-72 w-full rounded-2xl" />}>
          <SignedIn path="/app/account/notifications">{() => <SettingsData />}</SignedIn>
        </Suspense>
      </TaskLayout>
    </AppPage>
  );
}

async function SettingsData() {
  const res = await getNotificationSettings();
  if (!res.ok) return <ErrorState title="Your settings didn't load" message={res.error.message} className="rounded-2xl border border-sand-200" />;
  return <NotificationSettingsForm initial={res.data} />;
}
