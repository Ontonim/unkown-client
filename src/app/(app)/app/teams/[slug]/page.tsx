import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isTeamSlug, TEAMS_PATH, teamHref } from "@/lib/teams/teams";
import { AppPage } from "@/components/app-shell/AppShell";
import { BackLink } from "@/components/app-shell/BackLink";
import { SignedIn } from "@/components/app-shell/SignedIn";
import { TeamScreen } from "@/components/teams/TeamScreen";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = { title: "Team" };

/** One team: where its link, its invites and its notifications lead. */
export default function TeamPage({ params }: PageProps<"/app/teams/[slug]">) {
  return (
    <AppPage>
      <BackLink fallback={TEAMS_PATH} label="Back" />
      <div className="mt-2">
        <Suspense fallback={<Skeleton className="h-80 w-full rounded-3xl" />}>
          <TeamLoader params={params} />
        </Suspense>
      </div>
    </AppPage>
  );
}

async function TeamLoader({ params }: { params: PageProps<"/app/teams/[slug]">["params"] }) {
  const { slug } = await params;
  if (!isTeamSlug(slug)) notFound();
  return <SignedIn path={teamHref(slug)}>{(user) => <TeamScreen slug={slug} verified={user.kycStatus === "approved"} />}</SignedIn>;
}
