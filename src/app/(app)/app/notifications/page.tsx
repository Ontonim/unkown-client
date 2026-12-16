import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getNotifications } from "@/lib/api/account-data";
import { AppPage, AppPageTitle } from "@/components/app-shell/AppShell";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { BackLink } from "@/components/app-shell/BackLink";
import { NotificationList } from "@/components/notifications/NotificationList";
import { ErrorState, Icon } from "@/components/ui";
import { NotificationsSkeleton } from "@/components/skeletons/ScreenSkeletons";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return (
    <AppPage>
      <div className="-mt-2 mb-3 flex items-center justify-between gap-3 lg:mt-0">
        <BackLink fallback="/app" />
        <Link
          href="/app/account/notifications"
          className="-mr-3 inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-navy-700 hover:bg-navy-50"
        >
          <Icon name="mail" className="size-4" />
          Email notifications
        </Link>
      </div>
      <AppPageTitle>Notifications</AppPageTitle>
      <div className="lg:mt-4">
        <Suspense fallback={<NotificationsSkeleton />}>
          <SignedIn path="/app/notifications">{() => <NotificationsData />}</SignedIn>
        </Suspense>
      </div>
    </AppPage>
  );
}

async function NotificationsData() {
  const res = await getNotifications();
  if (!res.ok) return <ErrorState title="Your notifications didn't load" message={res.error.message} className="rounded-2xl border border-sand-200" />;
  // The server's "now" groups the first paint the same way the browser will.
  return <NotificationList initial={res.data} serverNow={new Date().toISOString()} />;
}
