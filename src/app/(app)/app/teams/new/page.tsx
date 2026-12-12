import type { Metadata } from "next";
import { Suspense } from "react";
import { TEAMS_PATH } from "@/lib/teams/teams";
import { AppPage } from "@/components/app-shell/AppShell";
import { PageHeader } from "@/components/app-shell/PageLayout";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { TeamForm } from "@/components/teams/TeamForm";
import { VerifyFirst } from "@/components/teams/parts";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Start a team" };

export default function NewTeamPage() {
  return (
    <AppPage>
      <PageHeader
        back={{ href: TEAMS_PATH, label: "Team" }}
        title="Start a team"
        intro="You'll be the leader: you invite investors, approve who joins and choose moderators."
      />
      <div className="mt-6 max-w-[40rem]">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
          <SignedIn path={`${TEAMS_PATH}/new`}>{(user) => (user.kycStatus === "approved" ? <TeamForm /> : <VerifyFirst />)}</SignedIn>
        </Suspense>
      </div>
    </AppPage>
  );
}
