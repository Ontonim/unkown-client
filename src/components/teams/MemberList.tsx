"use client";

import { useMembers } from "@/hooks/teams/useTeams";
import { initialsOf } from "@/lib/browse/format";
import { roleLabel } from "@/lib/teams/teams";
import type { Team } from "@/types/teams";
import { Sheet } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { TeamButton, TeamError } from "./parts";

/** The team's members. The leader and moderators get a menu on those they can act on. */
export function MemberList({ team }: { team: Team }) {
  const { member, step, busy, error, show, ask, hide, remove, setModerator, makeLeader } = useMembers(team.slug);
  const isLeader = team.myRole === "leader";
  const members = team.members;

  if (!members) return <p className="text-sm text-ink-500">This team keeps its member list private.</p>;

  const full = members.filter((m) => m.role === "moderator").length >= team.moderatorLimit;
  const title = !member
    ? "Member"
    : step === "remove"
      ? `Remove ${member.username}?`
      : step === "leader"
        ? `Make ${member.username} the leader?`
        : member.username;

  return (
    <>
      <ul className="divide-y divide-sand-200 overflow-hidden rounded-2xl border border-sand-200">
        {members.map((m) => (
          <li key={m.username} className="flex min-h-16 items-center gap-3 px-4 py-2">
            <span
              aria-hidden="true"
              className="label-mono flex size-9 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-700"
            >
              {initialsOf(m.username)}
            </span>
            <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-ink-900">
              {m.username}
              {m.you && <span className="font-normal text-ink-500"> (you)</span>}
            </span>
            {m.role !== "member" && (
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs font-semibold",
                  m.role === "leader" ? "bg-navy-900 text-white" : "bg-sand-100 text-ink-700",
                )}
              >
                {roleLabel[m.role]}
              </span>
            )}
            {m.canRemove && (
              <button
                type="button"
                onClick={() => show(m)}
                className="inline-flex h-11 shrink-0 items-center rounded-full px-3 text-sm font-semibold text-navy-700 hover:bg-navy-50"
              >
                Manage<span className="sr-only"> {m.username}</span>
              </button>
            )}
          </li>
        ))}
      </ul>
      {team.memberVisibility === "private" && team.myRole === "member" && (
        <p className="mt-3 text-xs text-ink-500">The leader keeps the rest of the list private.</p>
      )}

      <Sheet open={member !== null} onClose={hide} title={title}>
        {member && (
          <div className="flex flex-col gap-3">
            <TeamError error={error} />
            {step === "menu" && (
              <>
                {isLeader && member.role === "member" && (
                  <>
                    <TeamButton variant="secondary" disabled={busy !== null || full} onClick={() => setModerator(true)}>
                      Make moderator
                    </TeamButton>
                    <p className="text-xs text-ink-500">
                      {full
                        ? `A team this size can have ${team.moderatorLimit} ${team.moderatorLimit === 1 ? "moderator" : "moderators"}. Change a current one first.`
                        : "Moderators can invite investors, answer requests and remove members."}
                    </p>
                  </>
                )}
                {isLeader && member.role === "moderator" && (
                  <TeamButton variant="secondary" disabled={busy !== null} onClick={() => setModerator(false)}>
                    Make an ordinary member
                  </TeamButton>
                )}
                {isLeader && (
                  <TeamButton variant="secondary" disabled={busy !== null} onClick={() => ask("leader")}>
                    Hand over the team
                  </TeamButton>
                )}
                <TeamButton variant="danger" disabled={busy !== null} onClick={() => ask("remove")}>
                  Remove from team
                </TeamButton>
              </>
            )}
            {step === "remove" && (
              <>
                <p className="text-[15px] text-ink-700">They&apos;ll be told, and can join another team right away.</p>
                <TeamButton variant="danger" disabled={busy !== null} onClick={() => remove()}>
                  {busy ? "Removing…" : "Remove"}
                </TeamButton>
                <TeamButton variant="secondary" onClick={hide}>
                  Keep them
                </TeamButton>
              </>
            )}
            {step === "leader" && (
              <>
                <p className="text-[15px] text-ink-700">
                  They&apos;ll run the team, and you&apos;ll become an ordinary member. Only they can hand it back.
                </p>
                <TeamButton disabled={busy !== null} onClick={() => makeLeader()}>
                  {busy ? "Handing over…" : "Hand over the team"}
                </TeamButton>
                <TeamButton variant="secondary" onClick={hide}>
                  Stay leader
                </TeamButton>
              </>
            )}
          </div>
        )}
      </Sheet>
    </>
  );
}
