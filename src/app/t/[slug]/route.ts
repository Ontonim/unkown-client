import { NextResponse, type NextRequest } from "next/server";
import { isTeamSlug, TEAM_LINK_COOKIE, teamHref, TEAMS_PATH } from "@/lib/teams/teams";

/** A path, not a full address: behind a proxy the server doesn't know its own public name. */
const goTo = (path: string) => new NextResponse(null, { status: 307, headers: { Location: path } });

/**
 * A team's short link, /t/tigers. Opens the team in the app (signing in on the
 * way if needed). The cookie brings a brand-new investor back to the team from
 * the Team page, once their account is open.
 */
export async function GET(_request: NextRequest, { params }: RouteContext<"/t/[slug]">) {
  const slug = (await params).slug.toLowerCase();
  if (!isTeamSlug(slug)) return goTo(TEAMS_PATH);
  const response = goTo(teamHref(slug));
  response.cookies.set(TEAM_LINK_COOKIE, slug, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 7 * 86_400,
    path: "/app",
  });
  return response;
}
