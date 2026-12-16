/** @jest-environment jsdom */
import * as actions from "@/actions/teams/teams";
import { useInvite, useJoin, useLeaveTeam, useMembers, useTeamForm, useTeamTabs } from "@/hooks/teams/useTeams";
import type { Team, TeamMember } from "@/types/teams";
import { act, renderHook } from "@/test/render-hook";

const router = { push: jest.fn(), replace: jest.fn(), refresh: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));
jest.mock("@/actions/teams/teams", () => ({
  answerJoin: jest.fn(),
  askToJoin: jest.fn(),
  checkTeamSlug: jest.fn(),
  closeTeam: jest.fn(),
  createTeam: jest.fn(),
  inviteInvestor: jest.fn(),
  leaveTeam: jest.fn(),
  makeLeader: jest.fn(),
  removeMember: jest.fn(),
  searchInvestor: jest.fn(),
  setMemberRole: jest.fn(),
  updateTeam: jest.fn(),
  uploadTeamLogo: jest.fn(),
}));

const ok = (data: unknown = null) => ({ ok: true, data }) as never;
const no = (over: object = {}) => ({ ok: false, error: { code: "nope", message: "No.", ...over } }) as never;
const submitEvent = () => ({ preventDefault: jest.fn() }) as never;
const mock = jest.mocked(actions);

const member: TeamMember = { username: "karim", role: "member", joinedAt: "2026-12-11T10:00:00Z", you: false, canRemove: true };
const team: Team = {
  slug: "tigers",
  name: "Tigers",
  description: "",
  logoUrl: null,
  memberCount: 2,
  leader: "amina",
  memberVisibility: "members",
  moderatorLimit: 1,
  myRole: "leader",
  inAnotherTeam: false,
  invite: null,
  request: null,
  members: [member],
};

beforeEach(() => {
  jest.clearAllMocks();
  URL.createObjectURL = jest.fn(() => "blob:logo");
  URL.revokeObjectURL = jest.fn();
});

describe("useJoin", () => {
  it("accepts an invite and opens the team", async () => {
    mock.answerJoin.mockResolvedValue(ok({ slug: "tigers" }));
    const { result } = renderHook(() => useJoin());
    await act(() => result.current.accept("i1", "tigers"));
    expect(mock.answerJoin).toHaveBeenCalledWith("i1", "accept");
    expect(router.push).toHaveBeenCalledWith("/app/teams/tigers");
  });

  it("shows a refusal, and reads the page again because something changed", async () => {
    mock.answerJoin.mockResolvedValue(no({ code: "request_gone", message: "That request has ended." }));
    const { result } = renderHook(() => useJoin());
    await act(() => result.current.accept("i1", "tigers"));
    expect(router.push).not.toHaveBeenCalled();
    expect(router.refresh).toHaveBeenCalled();
    expect(result.current.error?.message).toBe("That request has ended.");
    mock.askToJoin.mockResolvedValue(ok(team));
    await act(async () => void (await result.current.ask("tigers")));
    expect(result.current).toMatchObject({ error: null, busy: null });
    await act(async () => void (await result.current.answer("i1", "decline")));
    expect(mock.answerJoin).toHaveBeenLastCalledWith("i1", "decline");
  });
});

describe("useMembers", () => {
  it("asks before removing, and stays open when it is refused", async () => {
    const { result } = renderHook(() => useMembers("tigers"));
    act(() => result.current.show(member));
    expect(result.current).toMatchObject({ member, step: "menu" });
    act(() => result.current.ask("remove"));
    expect(result.current.step).toBe("remove");
    mock.removeMember.mockResolvedValueOnce(no());
    await act(async () => void (await result.current.remove()));
    expect(result.current.member).toEqual(member);
    expect(result.current.error?.code).toBe("nope");
    mock.removeMember.mockResolvedValueOnce(ok(team));
    await act(async () => void (await result.current.remove()));
    expect(mock.removeMember).toHaveBeenCalledWith("tigers", "karim");
    expect(result.current.member).toBeNull();
  });

  it("changes roles and hands the team over", async () => {
    mock.setMemberRole.mockResolvedValue(ok(team));
    mock.makeLeader.mockResolvedValue(ok(team));
    const { result } = renderHook(() => useMembers("tigers"));
    act(() => result.current.ask("leader"));
    expect(result.current.member).toBeNull();
    for (const [on, role] of [[true, "moderator"], [false, "member"]] as const) {
      act(() => result.current.show(member));
      await act(async () => void (await result.current.setModerator(on)));
      expect(mock.setMemberRole).toHaveBeenLastCalledWith("tigers", "karim", role);
    }
    act(() => result.current.show(member));
    await act(async () => void (await result.current.makeLeader()));
    expect(mock.makeLeader).toHaveBeenCalledWith("tigers", "karim");
    act(() => result.current.show(member));
    act(() => result.current.hide());
    expect(result.current.member).toBeNull();
  });
});

describe("useInvite", () => {
  it("finds an investor and invites them", async () => {
    mock.searchInvestor.mockResolvedValue(ok({ found: { username: "karim", status: "free" } }));
    mock.inviteInvestor.mockResolvedValue(ok({ requests: [], invites: [] }));
    const { result } = renderHook(() => useInvite("tigers"));
    act(() => result.current.setQ("01712345678"));
    await act(() => result.current.onSubmit(submitEvent()));
    expect(mock.searchInvestor).toHaveBeenCalledWith("tigers", "01712345678");
    expect(result.current.found?.status).toBe("free");
    await act(() => result.current.invite());
    expect(mock.inviteInvestor).toHaveBeenCalledWith("tigers", "karim");
    expect(result.current.found?.status).toBe("invited");
    act(() => result.current.setQ("x"));
    expect(result.current.found).toBeNull();
    await act(() => result.current.invite());
    expect(mock.inviteInvestor).toHaveBeenCalledTimes(1);
  });

  it("says when nobody matches or the search is refused", async () => {
    const { result } = renderHook(() => useInvite("tigers"));
    mock.searchInvestor.mockResolvedValueOnce(ok({ found: null }));
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.problem).toContain("No investor has");
    mock.searchInvestor.mockResolvedValueOnce(no({ fields: { q: "Too short." } }));
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.problem).toBe("Too short.");
    mock.searchInvestor.mockResolvedValueOnce(no());
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.problem).toBe("No.");
  });
});

describe("useLeaveTeam", () => {
  it("leaves or closes after asking, and stays when refused", async () => {
    const { result } = renderHook(() => useLeaveTeam("tigers"));
    act(() => result.current.ask("leave"));
    mock.leaveTeam.mockResolvedValueOnce(no());
    await act(() => result.current.confirm());
    expect(result.current.asking).toBe("leave");
    expect(router.push).not.toHaveBeenCalled();
    mock.leaveTeam.mockResolvedValueOnce(ok());
    await act(() => result.current.confirm());
    expect(result.current.asking).toBeNull();
    expect(router.push).toHaveBeenCalledWith("/app/teams");

    act(() => result.current.ask("close"));
    mock.closeTeam.mockResolvedValueOnce(ok());
    await act(() => result.current.confirm());
    expect(mock.closeTeam).toHaveBeenCalledWith("tigers");
    act(() => result.current.ask("close"));
    act(() => result.current.stay());
    expect(result.current.asking).toBeNull();
  });
});

describe("useTeamForm", () => {
  const png = () => new File(["x"], "logo.png", { type: "image/png" });

  it("checks the form before sending anything", async () => {
    const { result } = renderHook(() => useTeamForm(null));
    await act(() => result.current.onSubmit(submitEvent()));
    expect(Object.keys(result.current.fields).sort()).toEqual(["name", "slug"]);
    expect(mock.createTeam).not.toHaveBeenCalled();
    act(() => result.current.set("name", "Dhaka Tigers"));
    expect(result.current.fields.name).toBeUndefined();
    act(() => result.current.set("slug", "Dhaka Tigers"));
    expect(result.current.form.slug).toBe("dhaka-tigers");
  });

  it("starts a team once, even if its logo has to be sent again", async () => {
    mock.createTeam.mockResolvedValue(ok(team));
    mock.uploadTeamLogo.mockResolvedValueOnce(no({ fields: { logo: "Too large." } })).mockResolvedValueOnce(ok(team));
    const { result } = renderHook(() => useTeamForm(null));
    act(() => {
      result.current.set("name", "Tigers");
      result.current.set("slug", "tigers");
      result.current.chooseLogo(png());
    });
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current).toMatchObject({ made: true, fields: { logo: "Too large." } });
    expect(router.replace).not.toHaveBeenCalled();
    await act(() => result.current.onSubmit(submitEvent()));
    expect(mock.createTeam).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith("/app/teams/tigers");
    act(() => result.current.skipLogo());
    expect(router.replace).toHaveBeenCalledTimes(2);
  });

  it("shows a refusal, and won't take a file that isn't an image", async () => {
    mock.createTeam.mockResolvedValueOnce(no({ code: "kyc_required" }));
    const { result } = renderHook(() => useTeamForm(null));
    act(() => {
      result.current.set("name", "Tigers");
      result.current.set("slug", "tigers");
      result.current.chooseLogo(null);
      result.current.chooseLogo(new File(["x"], "a.pdf", { type: "application/pdf" }));
      result.current.skipLogo();
    });
    expect(result.current.fields.logo).toContain("PNG");
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.error?.code).toBe("kyc_required");
    act(() => result.current.chooseLogo(png()));
    act(() => result.current.chooseLogo(png()));
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
    expect(result.current.logoPreview).toBe("blob:logo");
  });

  it("saves settings in place, and moves to the new address after a rename", async () => {
    mock.updateTeam.mockResolvedValueOnce(ok(team)).mockResolvedValueOnce(ok({ ...team, slug: "lions" }));
    const { result } = renderHook(() => useTeamForm(team));
    act(() => result.current.setVisibility("private"));
    await act(() => result.current.onSubmit(submitEvent()));
    expect(mock.updateTeam).toHaveBeenCalledWith("tigers", expect.objectContaining({ memberVisibility: "private" }));
    expect(result.current.done).toBe(true);
    expect(router.replace).not.toHaveBeenCalled();
    act(() => result.current.set("slug", "lions"));
    expect(result.current.done).toBe(false);
    await act(() => result.current.onSubmit(submitEvent()));
    expect(router.replace).toHaveBeenCalledWith("/app/teams/lions");
  });

  it("shows a taken username on its field", async () => {
    jest.useFakeTimers();
    mock.checkTeamSlug.mockResolvedValue(ok({ available: false, message: "Taken." }));
    const { result } = renderHook(() => useTeamForm(null));
    act(() => result.current.set("slug", "tigers"));
    await act(async () => void (await jest.advanceTimersByTimeAsync(600)));
    expect(result.current.fields.slug).toBe("Taken.");
    jest.useRealTimers();
  });
});

describe("useTeamTabs", () => {
  it("gives Settings to the leader only, and leaves it when the team is handed over", () => {
    let leader = true;
    const queue = { requests: [{ id: "r", username: "karim", expiresAt: "2026-12-12T10:00:00Z" }], invites: [] };
    const { result, rerender } = renderHook(() => useTeamTabs(leader ? queue : null, leader));
    expect(result.current.tabs.map((t) => t.label)).toEqual(["Members", "Requests (1)", "Invite", "Settings"]);
    act(() => result.current.setTab("settings"));
    expect(result.current.tab).toBe("settings");
    leader = false;
    rerender();
    expect(result.current.tab).toBe("members");
    expect(result.current.tabs.map((t) => t.label)).toEqual(["Members", "Requests", "Invite"]);
  });
});
