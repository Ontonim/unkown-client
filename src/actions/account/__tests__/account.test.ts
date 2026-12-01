import {
  changePassword,
  confirmTwoFactorChange,
  getStatementLink,
  removeDevice,
  saveNotificationSettings,
  startTwoFactorChange,
} from "@/actions/account/account";
import { isApiConfigured } from "@/lib/api/config";
import { apiMock, useApiMock } from "@/test/api-mock";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

const settings = { email: { investments: true, wallet: false, watchlist: true, companyUpdates: false } };

describe("account actions", () => {
  useApiMock();
  let log: jest.SpyInstance;
  beforeEach(() => {
    jest.mocked(isApiConfigured).mockReturnValue(true);
    log = jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  it("saves notification settings, sending only the known groups", async () => {
    apiMock.succeedsWith(settings);
    await expect(saveNotificationSettings({ email: { ...settings.email, extra: true } as never })).resolves.toEqual({ ok: true, data: settings });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/me/notification-settings", method: "PUT", data: settings });
    await expect(saveNotificationSettings({ email: { investments: "yes" } } as never)).resolves.toMatchObject({ ok: false });
    await expect(saveNotificationSettings(null as never)).resolves.toMatchObject({ ok: false });
  });

  it("gets a statement link", async () => {
    apiMock.succeedsWith({ url: "https://files.example/st_1.pdf", expiresAt: "2026-12-01T15:05:00Z" });
    await expect(getStatementLink("st_1")).resolves.toMatchObject({ ok: true, data: { url: "https://files.example/st_1.pdf" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/statements/st_1/download" });
    apiMock.succeedsWith({ url: "http://files.example/st_1.pdf", expiresAt: "2026-12-01T15:05:00Z" });
    await expect(getStatementLink("st_1")).resolves.toMatchObject({ ok: false, error: { code: "contract_mismatch" } });
  });

  it("signs a device out, explaining the current one", async () => {
    apiMock.succeedsWith(undefined, 204);
    await expect(removeDevice("dev_2")).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/me/devices/dev_2", method: "DELETE" });
    apiMock.failsWith({ code: "current_device" }, 409);
    await expect(removeDevice("dev_1")).resolves.toMatchObject({ ok: false, error: { message: expect.stringContaining("Use Sign out") } });
  });

  it("starts and confirms two-step sign-in changes", async () => {
    apiMock.succeedsWith({ id: "tfa_1" });
    await expect(startTwoFactorChange(true)).resolves.toEqual({ ok: true, data: { id: "tfa_1" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/me/2fa/setup", method: "POST" });
    await startTwoFactorChange(false);
    expect(apiMock.lastCall()).toEqual({ endpoint: "/me/2fa/disable", method: "POST" });

    apiMock.succeedsWith({ twoFactorEnabled: true });
    await expect(confirmTwoFactorChange("tfa_1", "123456")).resolves.toEqual({ ok: true, data: { twoFactorEnabled: true } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/me/2fa/confirm", method: "POST", data: { id: "tfa_1", code: "123456" } });

    apiMock.failsWith({ code: "otp_expired" }, 422);
    await expect(confirmTwoFactorChange("tfa_1", "123456")).resolves.toMatchObject({ ok: false, error: { message: expect.stringContaining("expired") } });
  });

  it("changes the password, putting a wrong current one under its field", async () => {
    apiMock.succeedsWith(undefined, 204);
    await expect(changePassword("Old-pass1", "New-pass22")).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/me/password", method: "PUT", data: { currentPassword: "Old-pass1", newPassword: "New-pass22" } });

    apiMock.failsWith({ code: "wrong_password" }, 422);
    await expect(changePassword("Old-pass1", "New-pass22")).resolves.toMatchObject({
      ok: false,
      error: { fields: { currentPassword: "That isn't your current password." } },
    });
  });

  it("refuses bad input without calling the API", async () => {
    await expect(getStatementLink("../x")).resolves.toMatchObject({ ok: false });
    await expect(removeDevice("")).resolves.toMatchObject({ ok: false });
    await expect(startTwoFactorChange("yes" as never)).resolves.toMatchObject({ ok: false });
    await expect(confirmTwoFactorChange("../x", "123456")).resolves.toMatchObject({ ok: false });
    await expect(confirmTwoFactorChange("tfa_1", "12")).resolves.toMatchObject({ ok: false, error: { fields: { code: expect.any(String) } } });
    await expect(changePassword("", "New-pass22")).resolves.toMatchObject({ ok: false, error: { fields: { currentPassword: expect.any(String) } } });
    await expect(changePassword("Old-pass1", "short")).resolves.toMatchObject({ ok: false, error: { fields: { newPassword: expect.any(String) } } });
    await expect(changePassword("Same-pass1", "Same-pass1")).resolves.toMatchObject({ ok: false, error: { fields: { newPassword: expect.any(String) } } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("says the service isn't connected without an API", async () => {
    jest.mocked(isApiConfigured).mockReturnValue(false);
    for (const call of [
      () => saveNotificationSettings(settings),
      () => getStatementLink("st_1"),
      () => removeDevice("dev_2"),
      () => startTwoFactorChange(true),
      () => confirmTwoFactorChange("tfa_1", "123456"),
      () => changePassword("Old-pass1", "New-pass22"),
    ]) {
      await expect(call()).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    }
  });
});
