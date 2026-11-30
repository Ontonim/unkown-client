import { ACCESS_COOKIE, REFRESH_COOKIE, REMEMBER_COOKIE } from "@/lib/api/config";
import { __resetRefreshCache, refreshTokens, tokenCookies } from "@/lib/api/tokens";
import { makeTokenBody } from "@/test/factories";

const BASE = "https://api.example.test/api";
const fetchMock = jest.fn<Promise<Response>, [string, RequestInit]>();
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

beforeEach(() => {
  process.env.API_BASE_URL = BASE;
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  __resetRefreshCache();
});
afterAll(() => {
  delete process.env.API_BASE_URL;
});

describe("tokenCookies", () => {
  const tokens = { accessToken: "acc", refreshToken: "ref", expiresIn: 900 };

  it("drops the access cookie a little before the token expires", () => {
    const [access] = tokenCookies(tokens, false);
    expect(access).toMatchObject({ name: ACCESS_COOKIE, value: "acc", options: { maxAge: 870, httpOnly: true } });
  });

  it("never gives the access cookie less than a minute", () => {
    expect(tokenCookies({ ...tokens, expiresIn: 10 }, false)[0].options.maxAge).toBe(60);
  });

  it("makes the refresh token a browser-session cookie without remember", () => {
    const writes = tokenCookies(tokens, false);
    expect(writes.map((w) => w.name)).toEqual([ACCESS_COOKIE, REFRESH_COOKIE]);
    expect(writes[1].options).not.toHaveProperty("maxAge");
  });

  it("keeps the refresh token for 30 days, and marks the device, with remember", () => {
    const writes = tokenCookies(tokens, true);
    expect(writes.map((w) => w.name)).toEqual([ACCESS_COOKIE, REFRESH_COOKIE, REMEMBER_COOKIE]);
    expect(writes[1].options.maxAge).toBe(30 * 24 * 60 * 60);
  });
});

describe("refreshTokens", () => {
  it("swaps the refresh token for a new pair", async () => {
    fetchMock.mockResolvedValue(json(makeTokenBody({ accessToken: "new-acc", refreshToken: "new-ref" })));
    await expect(refreshTokens("old-ref")).resolves.toEqual({
      ok: true,
      tokens: { accessToken: "new-acc", refreshToken: "new-ref", expiresIn: 900 },
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${BASE}/auth/refresh`);
    expect(init).toMatchObject({ method: "POST", body: JSON.stringify({ refreshToken: "old-ref" }) });
  });

  it("uses the API only once for the same token, even when asked at the same time", async () => {
    fetchMock.mockResolvedValue(json(makeTokenBody()));
    const [a, b] = await Promise.all([refreshTokens("same"), refreshTokens("same")]);
    await refreshTokens("same");
    expect(a).toEqual(b);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([400, 401, 403])("treats a %i as the end of the session", async (status) => {
    fetchMock.mockResolvedValue(json({ error: { code: "REFRESH_INVALID", message: "No." } }, status));
    await expect(refreshTokens("dead")).resolves.toEqual({ ok: false, rejected: true });
  });

  it("treats a server error as a hiccup, and tries again next time", async () => {
    fetchMock.mockResolvedValueOnce(json({}, 503)).mockResolvedValueOnce(json(makeTokenBody()));
    await expect(refreshTokens("t")).resolves.toEqual({ ok: false, rejected: false });
    await expect(refreshTokens("t")).resolves.toMatchObject({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("treats a network failure as a hiccup", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(refreshTokens("t")).resolves.toEqual({ ok: false, rejected: false });
  });

  it("treats an unreadable answer as a hiccup and logs it", async () => {
    const log = jest.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockResolvedValue(json({ accessToken: 1 }));
    await expect(refreshTokens("t")).resolves.toEqual({ ok: false, rejected: false });
    expect(log).toHaveBeenCalledWith(expect.stringContaining("POST /auth/refresh"));
    log.mockRestore();
  });

  it("does nothing without an API", async () => {
    delete process.env.API_BASE_URL;
    await expect(refreshTokens("t")).resolves.toEqual({ ok: false, rejected: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
