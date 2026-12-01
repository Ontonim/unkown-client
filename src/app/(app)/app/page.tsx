import { Suspense } from "react";
import { AppPage } from "@/components/app-shell/AppShell";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { AccountSummarySkeleton } from "@/components/home/AccountSummary";
import { HomeView } from "@/components/home/HomeView";
import { PullToRefresh, Skeleton } from "@/components/ui";

export default function HomePage() {
  return (
    <AppPage>
      <PullToRefresh>
        <Suspense fallback={<HomeSkeleton />}>
          <SignedIn path="/app">{(user) => <HomeView user={user} />}</SignedIn>
        </Suspense>
      </PullToRefresh>
    </AppPage>
  );
}

function HomeSkeleton() {
  return (
    <div className="space-y-8">
      <Skeleton className="h-8 w-48" />
      <AccountSummarySkeleton />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-80 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
