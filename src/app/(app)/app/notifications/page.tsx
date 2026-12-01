import type { Metadata } from "next";
import { Suspense } from "react";
import { getNotifications } from "@/lib/api/account-data";
import { AppPage, AppPageTitle } from "@/components/app-shell/AppShell";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { NotificationList } from "@/components/notifications/NotificationList";
import { ErrorState, Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return (
    <AppPage>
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

function NotificationsSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-11 w-40" />
      <Skeleton className="h-4 w-16" />
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-20 w-full rounded-2xl" />
      ))}
    </div>
  );
}
