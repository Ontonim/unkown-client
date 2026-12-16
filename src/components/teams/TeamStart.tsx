"use client";

import Link from "next/link";
import { useJoin } from "@/hooks/teams/useTeams";
import { membersText, TEAMS_PATH, teamHref } from "@/lib/teams/teams";
import { formatWhen } from "@/lib/wallet/format";
import type { MyTeams, TeamCard } from "@/types/teams";
import { CompanyLogo } from "@/components/products/Visuals";
import { ButtonLink, EmptyState } from "@/components/ui";
import { TeamButton, TeamError, VerifyFirst } from "./parts";

function TeamName({ team, line }: { team: TeamCard; line: string }) {
  return (
    <Link href={teamHref(team.slug)} className="flex min-w-0 flex-1 basis-56 items-center gap-3 rounded-lg">
      <CompanyLogo name={team.name} logoUrl={team.logoUrl} />
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-semibold text-ink-900">{team.name}</span>
        <span className="block text-xs text-ink-500" suppressHydrationWarning>
          {line}
        </span>
      </span>
    </Link>
  );
}

/** The Team page for someone not in a team: invites to choose from, requests sent, or start one. */
export function TeamStart({ mine, linkedSlug, verified }: { mine: MyTeams; linkedSlug: string | null; verified: boolean }) {
  const { busy, error, answer, accept } = useJoin();
  const { invites, requests } = mine;
  const known = [...invites, ...requests].some((j) => j.team.slug === linkedSlug);
  const row = "flex flex-wrap items-center gap-3 rounded-2xl border border-sand-200 p-4";

  return (
    <div className="max-w-[40rem] space-y-8">
      <TeamError error={error} />

      {linkedSlug && !known && (
        <div className={row}>
          <p className="min-w-0 flex-1 basis-48 text-[15px] break-words text-ink-900">
            You opened a link to <span className="font-semibold">@{linkedSlug}</span>.
          </p>
          <ButtonLink href={teamHref(linkedSlug)} variant="secondary">
            See the team
          </ButtonLink>
        </div>
      )}

      {invites.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-ink-900">{invites.length === 1 ? "You have an invite" : "Choose a team"}</h2>
          <p className="mt-1 text-sm text-ink-500">You can be in one team at a time. Accepting an invite ends any others.</p>
          <ul className="mt-3 space-y-3">
            {invites.map((i) => (
              <li key={i.id} className={row}>
                <TeamName team={i.team} line={`${membersText(i.team.memberCount)} · answer by ${formatWhen(i.expiresAt)}`} />
                <span className="flex gap-2">
                  {verified && (
                    <TeamButton disabled={busy !== null} onClick={() => void accept(i.id, i.team.slug)}>
                      {busy === `accept:${i.id}` ? "Joining…" : "Accept"}
                      <span className="sr-only"> {i.team.name}</span>
                    </TeamButton>
                  )}
                  <TeamButton variant="secondary" disabled={busy !== null} onClick={() => void answer(i.id, "decline")}>
                    Decline<span className="sr-only"> {i.team.name}</span>
                  </TeamButton>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {requests.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-ink-900">You&apos;ve asked to join</h2>
          <ul className="mt-3 space-y-3">
            {requests.map((r) => (
              <li key={r.id} className={row}>
                <TeamName team={r.team} line={`They can answer until ${formatWhen(r.expiresAt)}`} />
                <TeamButton variant="secondary" disabled={busy !== null} onClick={() => void answer(r.id, "cancel")}>
                  Cancel<span className="sr-only"> request to {r.team.name}</span>
                </TeamButton>
              </li>
            ))}
          </ul>
        </section>
      )}

      {verified ? (
        <EmptyState
          icon="users"
          title={invites.length ? "Or start your own" : "Join a team or start one"}
          action={<ButtonLink href={`${TEAMS_PATH}/new`}>Start a team</ButtonLink>}
          className="rounded-2xl border border-sand-200"
        >
          Start one and invite other investors, or open a link from a team you want to join. You can leave at any time.
        </EmptyState>
      ) : (
        <VerifyFirst />
      )}
    </div>
  );
}
