import * as actions from "@/actions/teams/teams";
import { isApiConfigured } from "@/lib/api/config";
import { getMyTeams, getTeam, getTeamQueue } from "@/lib/api/teams-data";
import { apiMock, useApiMock } from "@/test/api-mock";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

const card = { slug: "tigers", name: "Tigers", description: "", logoUrl: null, memberCount: 1, leader: "amina" };
const team = {
  ...card,
  memberVisibility: "members",
  moderatorLimit: 1,
  myRole: "leader",
  inAnotherTeam: false,
  invite: null,
  request: null,
  members: [{ username: "amina", role: "leader", joinedAt: "2026-12-11T10:00:00Z", you: true, canRemove: false }],
};
const queue = { requests: [{ id: "r1", username: "karim", expiresAt: "2026-12-12T10:00:00Z" }], invites: [] };
const input = { name: "Tigers", slug: "tigers", description: "" };

describe("team actions", () => {
  useApiMock();
  let log: jest.SpyInstance;
  beforeEach(() => {
    jest.mocked(isApiConfigured).mockReturnValue(true);
    log = jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  it("reads each address, and refuses an answer in the wrong shape", async () => {
    apiMock.succeedsWith({ team: null, invites: [], requests: [] });
    await expect(getMyTeams()).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/teams/me" });
    apiMock.succeedsWith(team);
    await expect(getTeam("tigers")).resolves.toMatchObject({ ok: true, data: { myRole: "leader" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/teams/tigers" });
    apiMock.succeedsWith({ requests: "no" });
    await expect(getTeamQueue("tigers")).resolves.toMatchObject({ ok: false, error: { code: "contract_mismatch" } });
  });

  it("calls the right endpoint for each change", async () => {
    const cases: Array<[() => Promise<unknown>, unknown, object]> = [
      [() => actions.createTeam(input), team, { endpoint: "/teams", method: "POST", data: input }],
      [() => actions.askToJoin("tigers"), team, { endpoint: "/teams/tigers/join-requests", method: "POST" }],
      [() => actions.answerJoin("r1", "approve"), { slug: "tigers" }, { endpoint: "/teams/join-requests/r1/approve", method: "POST" }],
      [() => actions.searchInvestor("tigers", " 01712345678 "), { found: null }, { endpoint: "/teams/tigers/search", method: "POST", data: { q: "01712345678" } }],
      [() => actions.inviteInvestor("tigers", "karim"), queue, { endpoint: "/teams/tigers/invites", method: "POST", data: { username: "karim" } }],
      [() => actions.removeMember("tigers", "karim"), team, { endpoint: "/teams/tigers/members/karim", method: "DELETE" }],
      [() => actions.setMemberRole("tigers", "karim", "moderator"), team, { endpoint: "/teams/tigers/members/karim", method: "PATCH", data: { role: "moderator" } }],
      [() => actions.makeLeader("tigers", "karim"), team, { endpoint: "/teams/tigers/leader", method: "POST", data: { username: "karim" } }],
      [() => actions.leaveTeam(), undefined, { endpoint: "/teams/leave", method: "POST" }],
      [() => actions.closeTeam("tigers"), undefined, { endpoint: "/teams/tigers/close", method: "POST" }],
    ];
    for (const [call, answer, request] of cases) {
      apiMock.succeedsWith(answer);
      await expect(call()).resolves.toMatchObject({ ok: true });
      expect(apiMock.lastCall()).toMatchObject(request);
    }
  });

  it("sends a new username only when it changed", async () => {
    apiMock.succeedsWith(team);
    await actions.updateTeam("tigers", { ...input, memberVisibility: "private" });
    expect(apiMock.lastCall().data).toEqual({ name: "Tigers", description: "", memberVisibility: "private" });
    await actions.updateTeam("tigers", { ...input, slug: "lions", memberVisibility: "private" });
    expect(apiMock.lastCall().data).toMatchObject({ slug: "lions" });
  });

  it("uploads a logo, and only an image", async () => {
    const form = (type: string) => {
      const f = new FormData();
      f.append("logo", new File(["x"], "logo", { type }));
      return f;
    };
    apiMock.succeedsWith(team);
    await expect(actions.uploadTeamLogo("tigers", form("image/png"))).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/teams/tigers/logo", method: "PUT" });
    await expect(actions.uploadTeamLogo("tigers", form("image/svg+xml"))).resolves.toMatchObject({ ok: false, error: { fields: { logo: expect.any(String) } } });
    await expect(actions.uploadTeamLogo("tigers", new FormData())).resolves.toMatchObject({ ok: false });
  });

  it("says whether a username is free, and why a reserved one isn't", async () => {
    apiMock.succeedsWith({ available: true });
    await expect(actions.checkTeamSlug("tigers")).resolves.toEqual({ ok: true, data: { available: true, message: null } });
    apiMock.succeedsWith({ available: false });
    await expect(actions.checkTeamSlug("tigers")).resolves.toMatchObject({ data: { message: "That team username is taken." } });
    apiMock.failsWith({ code: "validation_failed", fields: { slug: "Choose another username." } }, 422);
    await expect(actions.checkTeamSlug("admin")).resolves.toEqual({ ok: true, data: { available: false, message: "Choose another username." } });
    apiMock.failsWith({ code: "server_error" }, 500);
    await expect(actions.checkTeamSlug("tigers")).resolves.toMatchObject({ ok: false });
  });

  it("refuses bad input without calling the API", async () => {
    const bad = "../admin";
    const calls = [
      actions.checkTeamSlug(bad),
      actions.createTeam({ ...input, name: "x" }),
      actions.updateTeam(bad, { ...input, memberVisibility: "public" }),
      actions.updateTeam("tigers", { ...input, slug: "!", memberVisibility: "public" }),
      actions.updateTeam("tigers", { ...input, memberVisibility: "all" as never }),
      actions.uploadTeamLogo(bad, new FormData()),
      actions.askToJoin(bad),
      actions.answerJoin("a/b", "accept"),
      actions.answerJoin("r1", "steal" as never),
      actions.searchInvestor(bad, "karim"),
      actions.searchInvestor("tigers", " a "),
      actions.searchInvestor("tigers", null as never),
      actions.inviteInvestor("tigers", "../x"),
      actions.removeMember("tigers", "a/b"),
      actions.setMemberRole("tigers", "karim", "leader" as never),
      actions.makeLeader(bad, "karim"),
      actions.closeTeam(bad),
    ];
    for (const call of calls) await expect(call).resolves.toMatchObject({ ok: false });
    expect(apiMock.raw).not.toHaveBeenCalled();
  });

  it("passes the API's refusal on, and says when there is no API", async () => {
    apiMock.failsWith({ code: "already_in_team", message: "Leave your current team first." }, 409);
    await expect(actions.createTeam(input)).resolves.toMatchObject({ ok: false, error: { code: "already_in_team" } });
    await expect(actions.leaveTeam()).resolves.toMatchObject({ ok: false, error: { code: "already_in_team" } });
    jest.mocked(isApiConfigured).mockReturnValue(false);
    await expect(actions.createTeam(input)).resolves.toMatchObject({ error: { code: "api_not_configured" } });
    await expect(actions.leaveTeam()).resolves.toMatchObject({ error: { code: "api_not_configured" } });
  });
});
