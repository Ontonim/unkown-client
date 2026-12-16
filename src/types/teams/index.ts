/** Investor teams (unknown-backend/TEAM_FEATURE_PLAN.md, step 1). No money here. */

export type TeamRole = "leader" | "moderator" | "member";
/** Who can see the member list. */
export type TeamVisibility = "public" | "members" | "private";

export type TeamCard = {
  slug: string;
  name: string;
  description: string;
  logoUrl: string | null;
  memberCount: number;
  /** The leader's username. */
  leader: string | null;
};

export type TeamMember = {
  username: string;
  role: TeamRole;
  joinedAt: string;
  you: boolean;
  canRemove: boolean;
};

export type OpenJoin = { id: string; expiresAt: string };

export type Team = TeamCard & {
  memberVisibility: TeamVisibility;
  moderatorLimit: number;
  /** Null when you're not in this team. */
  myRole: TeamRole | null;
  inAnotherTeam: boolean;
  /** This team's open invite to you. */
  invite: OpenJoin | null;
  /** Your open request to join. */
  request: OpenJoin | null;
  /** Null when the leader hides the list from you. */
  members: TeamMember[] | null;
};

export type TeamJoin = OpenJoin & { team: TeamCard };

/** GET /teams/me */
export type MyTeams = { team: (TeamCard & { myRole: TeamRole }) | null; invites: TeamJoin[]; requests: TeamJoin[] };

export type QueueEntry = OpenJoin & { username: string };
/** GET /teams/{slug}/queue: for the leader and moderators. */
export type TeamQueue = { requests: QueueEntry[]; invites: QueueEntry[] };

export type FoundInvestor = { username: string; status: "free" | "invited" | "in_this_team" | "in_another_team" };
export type InvestorSearch = { found: FoundInvestor | null };

export type JoinAnswer = "approve" | "reject" | "accept" | "decline" | "cancel";
export type TeamInput = { name: string; slug: string; description: string };
