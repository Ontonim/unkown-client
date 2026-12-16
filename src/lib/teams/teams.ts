import { siteUrl } from "@/data/site";
import type { FoundInvestor, TeamInput, TeamRole, TeamVisibility } from "@/types/teams";

/** Team rules that don't need React. The API checks all of these again. */

export const TEAMS_PATH = "/app/teams";
export const teamHref = (slug: string) => `${TEAMS_PATH}/${encodeURIComponent(slug)}`;
/** The short link a leader shares. */
export const teamLink = (slug: string) => `${siteUrl.replace(/\/+$/, "")}/t/${encodeURIComponent(slug)}`;

/** Remembers the team link someone opened before they had an account. */
export const TEAM_LINK_COOKIE = "unisonex_team_link";

const SLUG = /^[a-z0-9][a-z0-9_-]{1,28}[a-z0-9]$/;
export const isTeamSlug = (v: unknown): v is string => typeof v === "string" && SLUG.test(v);
/** Spaces become dashes while typing, so "Dhaka Tigers" works. */
export const toSlug = (v: string) => v.trimStart().toLowerCase().replace(/\s+/g, "-").slice(0, 30);

export const roleLabel: Record<TeamRole, string> = { leader: "Leader", moderator: "Moderator", member: "Member" };

export const VISIBILITY: Array<{ id: TeamVisibility; label: string; explain: string }> = [
  { id: "public", label: "Everyone", explain: "Any investor who opens your team sees who is in it." },
  { id: "members", label: "Members", explain: "Only people in the team see who else is in it." },
  { id: "private", label: "Leaders", explain: "Members see the leader and themselves. You and your moderators see everyone." },
];
export const isVisibility = (v: unknown): v is TeamVisibility => VISIBILITY.some((o) => o.id === v);

export const canManage = (role: TeamRole | null) => role === "leader" || role === "moderator";

export const foundText: Record<FoundInvestor["status"], string> = {
  free: "Not in a team",
  invited: "Already has your invite",
  in_this_team: "Already in this team",
  in_another_team: "In another team, so they can't be invited",
};

export const membersText = (n: number) => `${n} ${n === 1 ? "member" : "members"}`;

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** The name, username and description, tidied, with a message for each one that isn't right. */
export function checkTeam(input: Partial<TeamInput> | null | undefined): { value: TeamInput; fields: Record<string, string> } {
  const value = { name: text(input?.name), slug: text(input?.slug).toLowerCase(), description: text(input?.description) };
  const fields: Record<string, string> = {};
  if (value.name.length < 3) fields.name = "Use at least 3 characters.";
  else if (value.name.length > 40) fields.name = "Use 40 characters or fewer.";
  if (!isTeamSlug(value.slug)) fields.slug = "Use 3 to 30 small letters, numbers, - or _.";
  if (value.description.length > 300) fields.description = "Use 300 characters or fewer.";
  return { value, fields };
}

const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];

/** Null when the file can be a team logo. */
export function checkLogo(file: { size: number; type: string } | null | undefined): string | null {
  if (!file || file.size === 0) return "Choose an image.";
  if (!LOGO_TYPES.includes(file.type)) return "Use a PNG, JPEG or WebP image.";
  if (file.size > 2 * 1024 * 1024) return "Choose an image of 2 MB or less.";
  return null;
}
