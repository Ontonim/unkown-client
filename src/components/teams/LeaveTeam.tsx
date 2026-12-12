"use client";

import { useLeaveTeam } from "@/hooks/teams/useTeams";
import type { Team } from "@/types/teams";
import { Sheet } from "@/components/ui";
import { TeamButton, TeamError } from "./parts";

/** Leave the team; the leader can also close it. Both ask first. */
export function LeaveTeam({ team }: { team: Team }) {
  const { asking, ask, stay, confirm, busy, error } = useLeaveTeam(team.slug);
  const leader = team.myRole === "leader";
  // A leader with nobody to hand over to can only close the team.
  const alone = leader && team.memberCount === 1;
  const closing = asking === "close";
  const quiet = "inline-flex h-11 items-center rounded-full px-4 text-sm font-semibold text-danger-700 hover:bg-danger-50";

  return (
    <div className="-ml-4 flex flex-wrap gap-1">
      {!alone && (
        <button type="button" onClick={() => ask("leave")} className={quiet}>
          Leave team
        </button>
      )}
      {leader && (
        <button type="button" onClick={() => ask("close")} className={quiet}>
          Close team
        </button>
      )}

      <Sheet
        open={asking !== null}
        onClose={stay}
        title={closing ? "Close this team?" : "Leave this team?"}
        footer={
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <TeamButton variant="danger" className="sm:flex-1" disabled={busy} onClick={() => void confirm()}>
              {busy ? "One moment…" : closing ? "Close team" : "Leave team"}
            </TeamButton>
            <TeamButton variant="secondary" className="sm:flex-1" onClick={stay}>
              Stay
            </TeamButton>
          </div>
        }
      >
        <div className="space-y-3 text-[15px] text-ink-700">
          <TeamError error={error} />
          <p>
            {closing
              ? "Everyone leaves the team and its link stops working. This can't be undone."
              : leader
                ? "Your longest-serving moderator becomes the leader. If there isn't one, it's the member who has been here longest."
                : "You can join another team right away, or ask to come back."}
          </p>
          <p>Your investments and wallet don&apos;t change.</p>
        </div>
      </Sheet>
    </div>
  );
}
