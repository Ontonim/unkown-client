import { Suspense } from "react";
import { AppPage } from "@/components/app-shell/AppShell";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { HomeView } from "@/components/home/HomeView";
import { PullToRefresh } from "@/components/ui";
import { HomeSkeleton } from "@/components/skeletons/ScreenSkeletons";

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
