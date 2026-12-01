import { getDevices, getNotifications, getNotificationSettings, getStatements } from "@/lib/api/account-data";
import { isApiConfigured } from "@/lib/api/config";
import { loginChallenge, statementDownload, twoFactorState } from "@/lib/api/schemas/notifications";
import { apiMock, useApiMock } from "@/test/api-mock";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

const note = (over: Record<string, unknown> = {}) => ({
  id: "ntf_1",
  type: "payout",
  title: "Premium tea blend paid out $1,019.90",
  body: "Profit $20.00, fee $0.10.",
  createdAt: "2026-11-30T15:17:05Z",
  readAt: null,
  link: { kind: "investment", id: "inv_8f2c" },
  ...over,
});

describe("account data", () => {
  useApiMock();
  let log: jest.SpyInstance;
  beforeEach(() => {
    jest.mocked(isApiConfigured).mockReturnValue(true);
    log = jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  it("reads each endpoint at its path", async () => {
    apiMock.succeedsWith({});
    const calls: Array<[() => Promise<unknown>, string]> = [
      [() => getNotifications(), "/notifications"],
      [() => getNotifications("c 2"), "/notifications?cursor=c%202"],
      [() => getNotificationSettings(), "/me/notification-settings"],
      [() => getStatements(), "/statements"],
      [() => getDevices(), "/me/devices"],
    ];
    for (const [call, endpoint] of calls) {
      await call();
      expect(apiMock.lastCall()).toEqual({ endpoint });
    }
  });

  it("checks notifications, dropping a broken one", async () => {
    apiMock.succeedsWith({ data: [note(), { id: "broken" }], nextCursor: null });
    await expect(getNotifications("p1")).resolves.toMatchObject({
      ok: true,
      data: { data: [{ id: "ntf_1", type: "payout", link: { kind: "investment", id: "inv_8f2c" } }], nextCursor: null },
    });
    expect(log).toHaveBeenCalledWith(expect.stringContaining("[api contract] dropped notification"));
  });

  it("reads unknown types as other, and links it can't follow as none", async () => {
    apiMock.succeedsWith({
      data: [
        note({ id: "a", type: "tax_form", link: { kind: "investment", id: "inv_1" } }),
        note({ id: "b", link: { kind: "webinar", id: "w1" } }),
        note({ id: "c", link: { kind: "product", id: "../../admin" } }),
        note({ id: "d", link: { kind: "product" } }),
        note({ id: "e", link: undefined, body: undefined, readAt: undefined }),
        note({ id: "f", link: { kind: "security" } }),
      ],
      nextCursor: "c2",
    });
    const res = await getNotifications("p2");
    expect(res.ok && res.data.data.map((n) => [n.id, n.type, n.link.kind])).toEqual([
      ["a", "other", "investment"],
      ["b", "payout", "none"],
      ["c", "payout", "none"],
      ["d", "payout", "none"],
      ["e", "payout", "none"],
      ["f", "payout", "security"],
    ]);
    expect(res.ok && res.data.data[4]).toMatchObject({ body: "", readAt: null });
  });

  it("reads settings, a group left out as on", async () => {
    apiMock.succeedsWith({ email: { investments: false, wallet: true } });
    await expect(getNotificationSettings()).resolves.toMatchObject({
      ok: true,
      data: { email: { investments: false, wallet: true, watchlist: true, companyUpdates: true } },
    });
  });

  it("reads statements and devices as a list or { data }", async () => {
    const statement = { id: "st_1", period: "2026-11", kind: "monthly", readyAt: "2026-12-01T06:00:00Z" };
    apiMock.succeedsWith([statement, { id: "st_2", period: "2026", kind: "quarterly", readyAt: "2026-12-01T06:00:00Z" }]);
    await expect(getStatements()).resolves.toMatchObject({ ok: true, data: [statement] });

    apiMock.succeedsWith({ data: [{ id: "d1", lastActiveAt: "2026-12-01T14:00:00Z" }] });
    await expect(getDevices()).resolves.toMatchObject({ ok: true, data: [{ id: "d1", name: "Unknown device", location: null, current: false }] });
  });

  it("follows only https statement links", () => {
    expect(statementDownload({ url: "https://files.example/st_1.pdf?sig=1", expiresAt: "2026-12-01T15:05:00Z" })).toMatchObject({ ok: true });
    expect(statementDownload({ url: "javascript:alert(1)", expiresAt: "2026-12-01T15:05:00Z" })).toMatchObject({ ok: false, expected: "https URL", received: "other URL" });
    expect(statementDownload({ url: 7, expiresAt: "2026-12-01T15:05:00Z" })).toMatchObject({ ok: false, received: "number" });
  });

  it("reads the two-step answers", () => {
    expect(twoFactorState({ twoFactorEnabled: true })).toEqual({ ok: true, value: { twoFactorEnabled: true } });
    expect(loginChallenge({ twoFactor: { challengeId: "ch_1" } })).toEqual({ ok: true, value: { challengeId: "ch_1", phoneHint: "your phone" } });
  });

  it("turns a wrong shape into a contract error", async () => {
    apiMock.succeedsWith({ data: "nope", nextCursor: null });
    await expect(getNotifications("p3")).resolves.toMatchObject({ ok: false, error: { code: "contract_mismatch" } });
  });

  it("says 'not connected' without an API", async () => {
    jest.mocked(isApiConfigured).mockReturnValue(false);
    await expect(getStatements()).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
  });
});
