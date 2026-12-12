"use server";

import { universalApi, type ApiResult, type HttpMethod } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import { object, string, type Decoder } from "@/lib/api/decode";
import { errors, invalid } from "@/lib/api/errors";
import { availability } from "@/lib/api/schemas/availability";
import { investorSearch, team, teamQueue } from "@/lib/api/schemas/teams";
import { checkLogo, checkTeam, isTeamSlug, isVisibility } from "@/lib/teams/teams";
import { isUsername } from "@/lib/utils/validation";
import type { ActionResult, ApiError, Availability } from "@/types/shared";
import type { InvestorSearch, JoinAnswer, Team, TeamInput, TeamQueue, TeamVisibility } from "@/types/teams";

/** Everything an investor does with teams. Each action re-checks its input: server actions are public endpoints. */

const toAction = <T>(res: ApiResult<T>): ActionResult<T> => (res.ok ? { ok: true, data: res.data } : { ok: false, error: res.error });
const no = (error: ApiError): ActionResult<never> => ({ ok: false, error });
const noTeam = () => no({ code: "not_found", message: "We couldn't find that team.", status: 404 });
const wrong = () => no(invalid({ request: "That didn't work. Refresh the page and try again." }));

const ANSWERS: JoinAnswer[] = ["approve", "reject", "accept", "decline", "cancel"];
const isId = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(v);
const enc = encodeURIComponent;

async function send<T>(endpoint: string, method: HttpMethod, decode: Decoder<T>, data?: unknown): Promise<ActionResult<T>> {
  if (!isApiConfigured()) return no(errors.notConfigured());
  return toAction(checked(await universalApi({ endpoint, method, data, timeoutMs: 20_000 }), decode, `${method} ${endpoint}`));
}

/** For answers with no body (204). */
async function post(endpoint: string): Promise<ActionResult<null>> {
  if (!isApiConfigured()) return no(errors.notConfigured());
  const res = await universalApi({ endpoint, method: "POST" });
  return res.ok ? { ok: true, data: null } : no(res.error);
}

/** Whether a team username is free. A reserved word reads as taken, with the reason. */
export async function checkTeamSlug(slug: string): Promise<ActionResult<Availability>> {
  if (!isTeamSlug(slug)) return wrong();
  const res = await send(`/teams/check-slug?slug=${enc(slug)}`, "GET", availability);
  if (res.ok) return { ok: true, data: { ...res.data, message: res.data.available ? null : "That team username is taken." } };
  const message = res.error.fields?.slug;
  return message ? { ok: true, data: { available: false, message } } : res;
}

export async function createTeam(input: TeamInput): Promise<ActionResult<Team>> {
  const { value, fields } = checkTeam(input);
  if (Object.keys(fields).length) return no(invalid(fields));
  return send("/teams", "POST", team, value);
}

export async function updateTeam(slug: string, input: TeamInput & { memberVisibility: TeamVisibility }): Promise<ActionResult<Team>> {
  if (!isTeamSlug(slug)) return noTeam();
  const { value, fields } = checkTeam(input);
  if (Object.keys(fields).length) return no(invalid(fields));
  if (!isVisibility(input.memberVisibility)) return wrong();
  // Sent only when changed: an old team name that is reserved today still saves.
  const { slug: next, ...rest } = value;
  return send(`/teams/${slug}`, "PATCH", team, { ...rest, memberVisibility: input.memberVisibility, ...(next === slug ? {} : { slug: next }) });
}

export async function uploadTeamLogo(slug: string, form: FormData): Promise<ActionResult<Team>> {
  if (!isTeamSlug(slug)) return noTeam();
  const value = form.get("logo");
  const file = value instanceof File ? value : null;
  const problem = checkLogo(file);
  if (problem) return no(invalid({ logo: problem }));
  const out = new FormData();
  out.append("logo", file as File);
  return send(`/teams/${slug}/logo`, "PUT", team, out);
}

export async function askToJoin(slug: string): Promise<ActionResult<Team>> {
  if (!isTeamSlug(slug)) return noTeam();
  return send(`/teams/${slug}/join-requests`, "POST", team);
}

/** Answers an invite (accept, decline) or a request (approve, reject), or cancels either. */
export async function answerJoin(id: string, answer: JoinAnswer): Promise<ActionResult<{ slug: string }>> {
  if (!isId(id) || !ANSWERS.includes(answer)) return wrong();
  return send(`/teams/join-requests/${id}/${answer}`, "POST", object({ slug: string }));
}

/** By a whole mobile number or username; the API shows only the username. */
export async function searchInvestor(slug: string, q: string): Promise<ActionResult<InvestorSearch>> {
  if (!isTeamSlug(slug)) return noTeam();
  const clean = typeof q === "string" ? q.trim() : "";
  if (clean.length < 3 || clean.length > 40) return no(invalid({ q: "Enter a full mobile number or username." }));
  return send(`/teams/${slug}/search`, "POST", investorSearch, { q: clean });
}

export async function inviteInvestor(slug: string, username: string): Promise<ActionResult<TeamQueue>> {
  if (!isTeamSlug(slug) || !isUsername(username)) return wrong();
  return send(`/teams/${slug}/invites`, "POST", teamQueue, { username });
}

export async function removeMember(slug: string, username: string): Promise<ActionResult<Team>> {
  if (!isTeamSlug(slug) || !isUsername(username)) return wrong();
  return send(`/teams/${slug}/members/${enc(username)}`, "DELETE", team);
}

export async function setMemberRole(slug: string, username: string, role: "moderator" | "member"): Promise<ActionResult<Team>> {
  if (!isTeamSlug(slug) || !isUsername(username) || (role !== "moderator" && role !== "member")) return wrong();
  return send(`/teams/${slug}/members/${enc(username)}`, "PATCH", team, { role });
}

export async function makeLeader(slug: string, username: string): Promise<ActionResult<Team>> {
  if (!isTeamSlug(slug) || !isUsername(username)) return wrong();
  return send(`/teams/${slug}/leader`, "POST", team, { username });
}

export async function leaveTeam(): Promise<ActionResult<null>> {
  return post("/teams/leave");
}

export async function closeTeam(slug: string): Promise<ActionResult<null>> {
  if (!isTeamSlug(slug)) return noTeam();
  return post(`/teams/${slug}/close`);
}
