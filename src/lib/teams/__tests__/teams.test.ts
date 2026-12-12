import { appNotification } from "@/lib/api/schemas/notifications";
import { notificationHref } from "@/lib/notifications/notifications";
import { canManage, checkLogo, checkTeam, isTeamSlug, isVisibility, membersText, teamHref, teamLink, toSlug } from "@/lib/teams/teams";

describe("team rules", () => {
  it("accepts safe usernames only", () => {
    for (const good of ["abc", "tigers_01", "a-b"]) expect(isTeamSlug(good)).toBe(true);
    for (const bad of ["ab", "Tigers", "-abc", "abc_", "a b c", "a.b.c", "../x", "x".repeat(31), null]) expect(isTeamSlug(bad)).toBe(false);
    expect(toSlug(" Dhaka  Tigers")).toBe("dhaka-tigers");
  });

  it("builds the team's addresses", () => {
    expect(teamHref("tigers")).toBe("/app/teams/tigers");
    expect(teamLink("tigers")).toMatch(/^https?:\/\/[^/]+\/t\/tigers$/);
  });

  it("checks the form", () => {
    expect(checkTeam({ name: " Tigers ", slug: "Tigers", description: "" })).toEqual({ value: { name: "Tigers", slug: "tigers", description: "" }, fields: {} });
    expect(Object.keys(checkTeam(null).fields)).toEqual(["name", "slug"]);
    expect(Object.keys(checkTeam({ name: "x".repeat(41), slug: "tigers", description: "x".repeat(301) }).fields)).toEqual(["name", "description"]);
  });

  it("checks the logo", () => {
    expect(checkLogo({ size: 10, type: "image/webp" })).toBeNull();
    expect(checkLogo(null)).toBe("Choose an image.");
    expect(checkLogo({ size: 10, type: "image/svg+xml" })).toContain("PNG");
    expect(checkLogo({ size: 3 * 1024 * 1024, type: "image/png" })).toContain("2 MB");
  });

  it("knows who manages, and says it in words", () => {
    expect([canManage("leader"), canManage("moderator"), canManage("member"), canManage(null)]).toEqual([true, true, false, false]);
    expect([membersText(1), membersText(12)]).toEqual(["1 member", "12 members"]);
    expect([isVisibility("private"), isVisibility("secret")]).toEqual([true, false]);
  });
});

describe("team notifications", () => {
  const decode = (link: object) => appNotification({ id: "n1", type: "team_invite", title: "Tigers invited you", createdAt: "2026-12-11T10:00:00Z", link });

  it("open the team", () => {
    const res = decode({ kind: "team", id: "tigers" });
    expect(res).toMatchObject({ ok: true, value: { type: "team_invite" } });
    if (res.ok) expect(notificationHref(res.value)).toBe("/app/teams/tigers");
    expect(decode({ kind: "team", id: "../x" })).toMatchObject({ value: { link: { kind: "none" } } });
  });

  it("go to the Team page once you're out of the team", () => {
    expect(notificationHref({ type: "team_removed", link: { kind: "none" } })).toBe("/app/teams");
    expect(notificationHref({ type: "team_closed", link: { kind: "none" } })).toBe("/app/teams");
  });
});
