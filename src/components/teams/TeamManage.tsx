"use client";

import { useInvite, useJoin } from "@/hooks/teams/useTeams";
import { foundText, teamLink } from "@/lib/teams/teams";
import { formatWhen } from "@/lib/wallet/format";
import type { Team, TeamQueue } from "@/types/teams";
import { CopyButton, EmptyState, Field, TextInput, errorProps } from "@/components/ui";
import { TeamButton, TeamError } from "./parts";

const list = "divide-y divide-sand-200 overflow-hidden rounded-2xl border border-sand-200";
const row = "flex flex-wrap items-center gap-3 px-4 py-3";

/** Who has asked to join: approve or reject. */
export function JoinRequests({ requests }: { requests: TeamQueue["requests"] }) {
  const { busy, error, answer } = useJoin();
  return (
    <div className="space-y-4">
      <TeamError error={error} />
      {requests.length === 0 ? (
        <EmptyState icon="users" title="No requests right now">
          When someone opens your link and asks to join, they show here.
        </EmptyState>
      ) : (
        <ul className={list}>
          {requests.map((r) => (
            <li key={r.id} className={row}>
              <span className="min-w-0 flex-1 basis-40">
                <span className="block truncate text-[15px] font-medium text-ink-900">{r.username}</span>
                <span className="block text-xs text-ink-500" suppressHydrationWarning>
                  Answer by {formatWhen(r.expiresAt)}
                </span>
              </span>
              <span className="flex gap-2">
                <TeamButton disabled={busy !== null} onClick={() => void answer(r.id, "approve")}>
                  {busy === `approve:${r.id}` ? "Adding…" : "Approve"}
                  <span className="sr-only"> {r.username}</span>
                </TeamButton>
                <TeamButton variant="secondary" disabled={busy !== null} onClick={() => void answer(r.id, "reject")}>
                  Reject<span className="sr-only"> {r.username}</span>
                </TeamButton>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Share the link, invite by mobile number or username, and see invites still waiting. */
export function InvitePanel({ team, invites }: { team: Team; invites: TeamQueue["invites"] }) {
  const { q, setQ, found, problem, searching, inviting, error, onSubmit, invite } = useInvite(team.slug);
  const sent = useJoin();
  const link = teamLink(team.slug);

  return (
    <div className="max-w-[40rem] space-y-8">
      <section>
        <h2 className="text-lg font-semibold text-ink-900">Your team link</h2>
        <p className="mt-1 text-sm text-ink-500">Anyone who opens it can ask to join. You approve each request.</p>
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border border-sand-200 bg-sand-50 p-4">
          <p className="min-w-0 flex-1 basis-48 text-sm break-all text-ink-900">{link}</p>
          <CopyButton value={link} label="Copy link" />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-ink-900">Invite an investor</h2>
        <form onSubmit={onSubmit} noValidate className="mt-3">
          <Field id="team-find" label="Mobile number or username" hint="Type the whole number or username." error={problem ?? undefined}>
            <div className="flex gap-2">
              <TextInput
                id="team-find"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                {...errorProps("team-find", problem ?? undefined)}
              />
              <TeamButton type="submit" disabled={searching || q.trim().length < 3} className="h-12">
                {searching ? "Looking…" : "Find"}
              </TeamButton>
            </div>
          </Field>
        </form>
        <div aria-live="polite" className="mt-4 space-y-3">
          <TeamError error={error} />
          {found && (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-sand-200 p-4">
              <p className="min-w-0 flex-1 basis-40">
                <span className="block truncate text-[15px] font-medium text-ink-900">{found.username}</span>
                <span className="block text-xs text-ink-500">{foundText[found.status]}</span>
              </p>
              {found.status === "free" && (
                <TeamButton disabled={inviting} onClick={() => void invite()}>
                  {inviting ? "Inviting…" : "Invite"}
                </TeamButton>
              )}
            </div>
          )}
        </div>
      </section>

      {invites.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold text-ink-900">Waiting for an answer</h2>
          <div className="mt-3 space-y-3">
            <TeamError error={sent.error} />
            <ul className={list}>
              {invites.map((i) => (
                <li key={i.id} className={row}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium text-ink-900">{i.username}</span>
                    <span className="block text-xs text-ink-500" suppressHydrationWarning>
                      Ends {formatWhen(i.expiresAt)}
                    </span>
                  </span>
                  <TeamButton variant="secondary" disabled={sent.busy !== null} onClick={() => void sent.answer(i.id, "cancel")}>
                    Cancel<span className="sr-only"> invite to {i.username}</span>
                  </TeamButton>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
