"use client";

import { useJoin } from "@/hooks/teams/useTeams";
import { TEAMS_PATH } from "@/lib/teams/teams";
import { formatWhen } from "@/lib/wallet/format";
import type { Team } from "@/types/teams";
import { ButtonLink } from "@/components/ui";
import { TeamButton, TeamError, VerifyFirst } from "./parts";

/** For someone who isn't in this team: answer its invite, or ask to join. */
export function JoinPanel({ team, verified }: { team: Team; verified: boolean }) {
  const { busy, error, ask, answer } = useJoin();
  const { invite, request } = team;

  if (team.inAnotherTeam) {
    return (
      <div className="rounded-2xl border border-sand-200 bg-sand-50 p-5">
        <p className="text-[15px] font-semibold text-ink-900">You&apos;re already in a team</p>
        <p className="mt-1 text-sm text-ink-500">You can be in one team at a time. Leave yours first, then come back to join this one.</p>
        <ButtonLink href={TEAMS_PATH} variant="secondary" className="mt-4">
          Go to my team
        </ButtonLink>
      </div>
    );
  }
  if (!verified) return <VerifyFirst />;

  return (
    <div className="space-y-4 rounded-2xl border border-sand-200 p-5">
      <TeamError error={error} />
      {invite ? (
        <>
          <div>
            <p className="text-[15px] font-semibold text-ink-900">{team.name} invited you</p>
            <p className="mt-1 text-sm text-ink-500" suppressHydrationWarning>
              Answer by {formatWhen(invite.expiresAt)}. You can leave at any time.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <TeamButton disabled={busy !== null} onClick={() => void answer(invite.id, "accept")}>
              {busy === `accept:${invite.id}` ? "Joining…" : "Accept and join"}
            </TeamButton>
            <TeamButton variant="secondary" disabled={busy !== null} onClick={() => void answer(invite.id, "decline")}>
              Decline
            </TeamButton>
          </div>
        </>
      ) : request ? (
        <>
          <div>
            <p className="text-[15px] font-semibold text-ink-900">You&apos;ve asked to join</p>
            <p className="mt-1 text-sm text-ink-500" suppressHydrationWarning>
              They can answer until {formatWhen(request.expiresAt)}. We&apos;ll notify you.
            </p>
          </div>
          <TeamButton variant="secondary" disabled={busy !== null} onClick={() => void answer(request.id, "cancel")}>
            {busy ? "Cancelling…" : "Cancel request"}
          </TeamButton>
        </>
      ) : (
        <>
          <p className="text-sm text-ink-500">The leader or a moderator answers your request. You can leave at any time.</p>
          <TeamButton disabled={busy !== null} onClick={() => void ask(team.slug)}>
            {busy ? "Sending…" : "Ask to join"}
          </TeamButton>
        </>
      )}
    </div>
  );
}
