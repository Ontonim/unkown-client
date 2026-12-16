import { getTeam, getTeamQueue } from "@/lib/api/teams-data";
import { canManage, TEAMS_PATH } from "@/lib/teams/teams";
import { ButtonLink, EmptyState, ErrorState } from "@/components/ui";
import { TeamView } from "./TeamView";

/** Loads one team and, for its leader and moderators, who is waiting to join. */
export async function TeamScreen({ slug, verified }: { slug: string; verified: boolean }) {
  const res = await getTeam(slug);
  if (!res.ok) {
    if (res.status === 404) {
      return (
        <EmptyState icon="users" title="We can't find this team" action={<ButtonLink href={TEAMS_PATH}>Go to Team</ButtonLink>}>
          It may have closed or changed its username. Ask whoever sent you the link.
        </EmptyState>
      );
    }
    return <ErrorState title="This team didn't load" message={res.error.message} />;
  }
  if (!canManage(res.data.myRole)) return <TeamView team={res.data} queue={null} verified={verified} />;
  const queue = await getTeamQueue(slug);
  if (!queue.ok) return <ErrorState title="This team didn't load" message={queue.error.message} />;
  return <TeamView team={res.data} queue={queue.data} verified={verified} />;
}
