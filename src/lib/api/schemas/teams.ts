import { array, boolean, integer, isoDateTime, nullable, object, oneOf, string, withDefault, type Decoder } from "@/lib/api/decode";
import type { InvestorSearch, MyTeams, Team, TeamCard, TeamJoin, TeamQueue, TeamRole } from "@/types/teams";

/** Decoders for /teams. */

const role = oneOf<TeamRole>(["leader", "moderator", "member"], "member");
const openJoin = object({ id: string, expiresAt: isoDateTime });

const card = {
  slug: string,
  name: string,
  description: withDefault(string, ""),
  logoUrl: withDefault(nullable(string), null),
  memberCount: integer,
  leader: withDefault(nullable(string), null),
};
const teamCard: Decoder<TeamCard> = object(card);

/** GET /teams/{slug}, and every change that answers with the team. */
export const team: Decoder<Team> = object({
  ...card,
  memberVisibility: oneOf(["public", "members", "private"]),
  moderatorLimit: integer,
  myRole: nullable(role),
  inAnotherTeam: boolean,
  invite: nullable(openJoin),
  request: nullable(openJoin),
  members: nullable(array(object({ username: string, role, joinedAt: isoDateTime, you: boolean, canRemove: boolean }))),
});

const join: Decoder<TeamJoin> = object({ id: string, expiresAt: isoDateTime, team: teamCard });

/** GET /teams/me */
export const myTeams: Decoder<MyTeams> = object({
  team: nullable(object({ ...card, myRole: role })),
  invites: array(join),
  requests: array(join),
});

const entry = object({ id: string, username: string, expiresAt: isoDateTime });

/** GET /teams/{slug}/queue */
export const teamQueue: Decoder<TeamQueue> = object({ requests: array(entry), invites: array(entry) });

/** POST /teams/{slug}/search */
export const investorSearch: Decoder<InvestorSearch> = object({
  found: nullable(object({ username: string, status: oneOf(["free", "invited", "in_this_team", "in_another_team"]) })),
});
