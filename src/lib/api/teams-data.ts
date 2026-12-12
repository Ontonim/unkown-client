import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { read } from "@/lib/api/browse-data";
import { myTeams, team, teamQueue } from "@/lib/api/schemas/teams";
import type { MyTeams, Team, TeamQueue } from "@/types/teams";

/** Team reads. Server-only: the Team pages call these. */

const enc = encodeURIComponent;

export const getMyTeams = cache((): Promise<ApiResult<MyTeams>> => read("/teams/me", myTeams));
export const getTeam = cache((slug: string): Promise<ApiResult<Team>> => read(`/teams/${enc(slug)}`, team));
export const getTeamQueue = cache((slug: string): Promise<ApiResult<TeamQueue>> => read(`/teams/${enc(slug)}/queue`, teamQueue));
