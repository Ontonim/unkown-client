import { signIn, signOut, verifyLoginCode } from "@/actions/auth/login";
import { isApiConfigured } from "@/lib/api/config";
import { clearSession, readRefreshToken, saveTokens } from "@/lib/api/cookies";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeTokenBody, makeUser } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/cookies");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

const mockedRefresh = readRefreshToken as jest.MockedFunction<typeof readRefreshToken>;
const mockedIsConfigured = isApiConfigured as jest.MockedFunction<typeof isApiConfigured>;

const input = { username: "  Amina_Rahman ", password: "Password1", remember: true };
const tokens = { accessToken: "access.jwt.token", refreshToken: "refresh-token-0123456789abcdef", expiresIn: 900 };

describe("signIn", () => {
  useApiMock();
  beforeEach(() => jest.mocked(saveTokens).mockReset());

  it("checks the input before calling the API", async () => {
    const res = await signIn({ username: " ", password: "", remember: false });
    expect(res).toMatchObject({
      ok: false,
      error: { code: "validation_failed", fields: { username: expect.any(String), password: expect.any(String) } },
    });
    expect(apiMock.callCount()).toBe(0);
  });

  it("posts a normalised username for an investor account", async () => {
    apiMock.succeedsWith(makeTokenBody());
    await signIn(input);
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/auth/login",
      method: "POST",
      data: { identifier: "amina_rahman", password: "Password1", role: "USER" },
    });
  });

  it("keeps the tokens and returns the user", async () => {
    apiMock.succeedsWith(makeTokenBody());
    await expect(signIn(input)).resolves.toEqual({ ok: true, data: makeUser() });
    expect(saveTokens).toHaveBeenCalledWith(tokens, true);
  });

  it("keeps a browser-session sign-in for anything but remember: true", async () => {
    apiMock.succeedsWith(makeTokenBody());
    await signIn({ ...input, remember: "yes" as unknown as boolean });
    expect(saveTokens).toHaveBeenCalledWith(tokens, false);
  });

  it("reports a token response it can't read, and keeps nothing", async () => {
    const log = jest.spyOn(console, "error").mockImplementation(() => {});
    apiMock.succeedsWith({ user: {} });
    await expect(signIn(input)).resolves.toMatchObject({ ok: false, error: { code: "contract_mismatch" } });
    expect(saveTokens).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it.each([
    ["invalid_credentials", 401, /don't match/],
    ["otp_required", 403, /isn't confirmed/],
    ["account_suspended", 403, /suspended/],
  ])("explains %s in plain words", async (code, status, message) => {
    apiMock.failsWith({ code, message: "API wording" }, status);
    await expect(signIn(input)).resolves.toMatchObject({ ok: false, error: { code, message: expect.stringMatching(message) } });
  });

  it("passes other errors through", async () => {
    apiMock.failsWith({ code: "rate_limited", message: "Too many attempts.", retryAfterSeconds: 60 }, 429);
    await expect(signIn(input)).resolves.toMatchObject({
      ok: false,
      error: { code: "rate_limited", message: "Too many attempts.", retryAfterSeconds: 60 },
    });
  });
});

describe("two-step sign-in", () => {
  useApiMock();
  beforeEach(() => {
    jest.mocked(saveTokens).mockReset();
    mockedIsConfigured.mockReturnValue(true);
  });

  it("answers the challenge and keeps no tokens when a code is needed", async () => {
    apiMock.succeedsWith({ twoFactor: { challengeId: "ch_1", phoneHint: "+880 •••• ••78" } });
    await expect(signIn(input)).resolves.toEqual({ ok: true, data: { challengeId: "ch_1", phoneHint: "+880 •••• ••78" } });
    expect(saveTokens).not.toHaveBeenCalled();
  });

  it("signs in with the code and keeps the tokens", async () => {
    apiMock.succeedsWith(makeTokenBody());
    await expect(verifyLoginCode("ch_1", "123456", true)).resolves.toEqual({ ok: true, data: makeUser() });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/auth/login/2fa", method: "POST", data: { challengeId: "ch_1", code: "123456" } });
    expect(saveTokens).toHaveBeenCalledWith(tokens, true);
  });

  it("explains a wrong or expired code, and passes other errors on", async () => {
    apiMock.failsWith({ code: "invalid_otp" }, 422);
    await expect(verifyLoginCode("ch_1", "123456", false)).resolves.toMatchObject({ ok: false, error: { message: expect.stringContaining("isn't right") } });
    apiMock.failsWith({ code: "challenge_expired" }, 410);
    await expect(verifyLoginCode("ch_1", "123456", false)).resolves.toMatchObject({ ok: false, error: { message: expect.stringContaining("took too long") } });
    apiMock.failsWith({ code: "rate_limited", message: "Slow down." }, 429);
    await expect(verifyLoginCode("ch_1", "123456", false)).resolves.toMatchObject({ ok: false, error: { message: "Slow down." } });
  });

  it("checks the code and challenge before calling the API", async () => {
    await expect(verifyLoginCode("", "123456", false)).resolves.toMatchObject({ ok: false, error: { fields: { code: expect.any(String) } } });
    await expect(verifyLoginCode("ch_1", "12a", false)).resolves.toMatchObject({ ok: false, error: { fields: { code: expect.any(String) } } });
    mockedIsConfigured.mockReturnValue(false);
    await expect(verifyLoginCode("ch_1", "123456", false)).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    expect(apiMock.callCount()).toBe(0);
  });
});

describe("signOut", () => {
  useApiMock();
  beforeEach(() => {
    jest.mocked(clearSession).mockReset();
    mockedIsConfigured.mockReturnValue(true);
  });

  it("ends the refresh token at the API and clears the local cookies", async () => {
    mockedRefresh.mockResolvedValue("refresh-1");
    apiMock.succeedsWith(null, 204);
    await expect(signOut()).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/auth/logout", method: "POST", data: { refreshToken: "refresh-1" } });
    expect(clearSession).toHaveBeenCalled();
  });

  it("clears the cookies even when the API call fails", async () => {
    mockedRefresh.mockResolvedValue("refresh-1");
    apiMock.failsWith({ code: "server_error" }, 500);
    await expect(signOut()).resolves.toEqual({ ok: true, data: null });
    expect(clearSession).toHaveBeenCalled();
  });

  it("skips the API when nobody is signed in", async () => {
    mockedRefresh.mockResolvedValue(null);
    await signOut();
    expect(apiMock.callCount()).toBe(0);
    expect(clearSession).toHaveBeenCalled();
  });

  it("skips the API when none is connected", async () => {
    mockedRefresh.mockResolvedValue("refresh-1");
    mockedIsConfigured.mockReturnValue(false);
    await signOut();
    expect(apiMock.callCount()).toBe(0);
    expect(clearSession).toHaveBeenCalled();
  });
});
