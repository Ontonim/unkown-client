"use client";

import { useTeamTabs } from "@/hooks/teams/useTeams";
import { canManage, membersText, roleLabel } from "@/lib/teams/teams";
import type { Team, TeamQueue } from "@/types/teams";
import { BrandPanel } from "@/components/app-shell/BrandPanel";
import { CompanyLogo } from "@/components/products/Visuals";
import { Tabs } from "@/components/ui";
import { JoinPanel } from "./JoinPanel";
import { LeaveTeam } from "./LeaveTeam";
import { MemberList } from "./MemberList";
import { TeamForm } from "./TeamForm";
import { InvitePanel, JoinRequests } from "./TeamManage";

/** One team: its page for visitors and members, with the leader's and moderators' tools on tabs. */
export function TeamView({ team, queue, verified }: { team: Team; queue: TeamQueue | null; verified: boolean }) {
  const { tab, setTab, tabs } = useTeamTabs(queue, team.myRole === "leader");

  return (
    <div className="space-y-6">
      <BrandPanel className="rounded-3xl">
        <section aria-labelledby="team-name-heading" className="p-6 sm:p-7">
          <div className="flex items-center gap-4">
            <span className="shrink-0 rounded-lg ring-1 ring-white/20">
              <CompanyLogo name={team.name} logoUrl={team.logoUrl} size="lg" />
            </span>
            <div className="min-w-0 flex-1">
              <h1 id="team-name-heading" className="text-2xl font-semibold tracking-[-0.02em] break-words text-white">
                {team.name}
              </h1>
              <p className="mt-1 text-sm break-words text-navy-100">
                @{team.slug} · {membersText(team.memberCount)}
                {team.leader && ` · Led by ${team.leader}`}
              </p>
            </div>
          </div>
          {team.description && <p className="mt-4 max-w-[40rem] text-[15px] break-words text-navy-100">{team.description}</p>}
          {team.myRole && <p className="mt-4 text-sm font-semibold text-green-400">You&apos;re in this team · {roleLabel[team.myRole]}</p>}
        </section>
      </BrandPanel>

      {!team.myRole && <JoinPanel team={team} verified={verified} />}

      {canManage(team.myRole) ? (
        <Tabs label="Team" tabs={tabs} value={tab} onChange={setTab}>
          {tab === "members" && <MemberList team={team} />}
          {tab === "requests" && <JoinRequests requests={queue?.requests ?? []} />}
          {tab === "invite" && <InvitePanel team={team} invites={queue?.invites ?? []} />}
          {/* Keyed by the username, so after a rename the form starts again from what was saved. */}
          {tab === "settings" && <TeamForm key={team.slug} team={team} />}
        </Tabs>
      ) : (
        <section>
          <h2 className="mb-3 text-lg font-semibold text-ink-900">Members</h2>
          <MemberList team={team} />
        </section>
      )}

      {team.myRole && <LeaveTeam team={team} />}
    </div>
  );
}
