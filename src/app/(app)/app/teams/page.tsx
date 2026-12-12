import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { getMyTeams } from "@/lib/api/teams-data";
import { isTeamSlug, TEAM_LINK_COOKIE, TEAMS_PATH } from "@/lib/teams/teams";
import { AppPage, AppPageTitle } from "@/components/app-shell/AppShell";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { TeamScreen } from "@/components/teams/TeamScreen";
import { TeamStart } from "@/components/teams/TeamStart";
import { ErrorState, Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Team" };

export default function TeamsPage() {
  return (
    <AppPage>
      <Suspense fallback={<Skeleton className="h-80 w-full rounded-3xl" />}>
        <SignedIn path={TEAMS_PATH}>{(user) => <MyTeam verified={user.kycStatus === "approved"} />}</SignedIn>
      </Suspense>
    </AppPage>
  );
}

/** Your team, or how to get into one. */
async function MyTeam({ verified }: { verified: boolean }) {
  const res = await getMyTeams();
  if (!res.ok) return <ErrorState title="Your team didn't load" message={res.error.message} />;
  if (res.data.team) return <TeamScreen slug={res.data.team.slug} verified={verified} />;
  const linked = (await cookies()).get(TEAM_LINK_COOKIE)?.value;
  return (
    <>
      <AppPageTitle>Team</AppPageTitle>
      <div className="lg:mt-6">
        <TeamStart mine={res.data} linkedSlug={isTeamSlug(linked) ? linked : null} verified={verified} />
      </div>
    </>
  );
}
