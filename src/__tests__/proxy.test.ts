import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import { ACCESS_COOKIE, REFRESH_COOKIE, REMEMBER_COOKIE } from "@/lib/api/config";
import { refreshTokens } from "@/lib/api/tokens";

jest.mock("@/lib/api/tokens", () => ({
  ...jest.requireActual("@/lib/api/tokens"),
  refreshTokens: jest.fn(),
}));
const mockedRefresh = jest.mocked(refreshTokens);

const request = (path: string, cookies: Record<string, string> = {}) => {
  const req = new NextRequest(new URL(path, "https://unisonex.test"));
  for (const [name, value] of Object.entries(cookies)) req.cookies.set(name, value);
  return req;
};

const newTokens = { accessToken: "new-acc", refreshToken: "new-ref", expiresIn: 900 };

beforeEach(() => mockedRefresh.mockReset());

describe("proxy", () => {
  it("lets a signed-in visitor straight through", async () => {
    const res = await proxy(request("/app/wallet", { [ACCESS_COOKIE]: "acc" }));
    expect(res.headers.get("location")).toBeNull();
    expect(mockedRefresh).not.toHaveBeenCalled();
  });

  it("sends a visitor with no session from /app to sign in, back to the same page", async () => {
    const res = await proxy(request("/app/wallet?tab=history"));
    expect(res.headers.get("location")).toBe("https://unisonex.test/login?redirect=%2Fapp%2Fwallet%3Ftab%3Dhistory");
  });

  it("leaves public pages alone for a visitor with no session", async () => {
    const res = await proxy(request("/"));
    expect(res.headers.get("location")).toBeNull();
  });

  it("renews an expired access token and keeps the new pair", async () => {
    mockedRefresh.mockResolvedValue({ ok: true, tokens: newTokens });
    const res = await proxy(request("/app", { [REFRESH_COOKIE]: "old-ref" }));
    expect(mockedRefresh).toHaveBeenCalledWith("old-ref");
    expect(res.headers.get("location")).toBeNull();
    expect(res.cookies.get(ACCESS_COOKIE)?.value).toBe("new-acc");
    expect(res.cookies.get(REFRESH_COOKIE)?.value).toBe("new-ref");
    // Without "remember", the refresh cookie stays a browser-session cookie.
    expect(res.cookies.get(REFRESH_COOKIE)?.maxAge).toBeUndefined();
    // The page rendering now sees the new token too.
    expect(res.headers.get("x-middleware-request-cookie")).toContain(`${ACCESS_COOKIE}=new-acc`);
  });

  it("keeps a remembered session persistent when renewing it", async () => {
    mockedRefresh.mockResolvedValue({ ok: true, tokens: newTokens });
    const res = await proxy(request("/app", { [REFRESH_COOKIE]: "old-ref", [REMEMBER_COOKIE]: "1" }));
    expect(res.cookies.get(REFRESH_COOKIE)?.maxAge).toBe(30 * 24 * 60 * 60);
  });

  it("ends a rejected session: cookies cleared, /app goes to sign in", async () => {
    mockedRefresh.mockResolvedValue({ ok: false, rejected: true });
    const res = await proxy(request("/app/portfolio", { [REFRESH_COOKIE]: "dead" }));
    expect(res.headers.get("location")).toContain("/login?redirect=%2Fapp%2Fportfolio");
    expect(res.cookies.get(REFRESH_COOKIE)?.value).toBe("");
  });

  it("ends a rejected session on a public page without redirecting", async () => {
    mockedRefresh.mockResolvedValue({ ok: false, rejected: true });
    const res = await proxy(request("/", { [REFRESH_COOKIE]: "dead" }));
    expect(res.headers.get("location")).toBeNull();
    expect(res.cookies.get(ACCESS_COOKIE)?.value).toBe("");
  });

  it("keeps the refresh token when the API couldn't be reached", async () => {
    mockedRefresh.mockResolvedValue({ ok: false, rejected: false });
    const app = await proxy(request("/app", { [REFRESH_COOKIE]: "ref" }));
    expect(app.headers.get("location")).toContain("/login");
    expect(app.cookies.get(REFRESH_COOKIE)).toBeUndefined();
    const home = await proxy(request("/", { [REFRESH_COOKIE]: "ref" }));
    expect(home.headers.get("location")).toBeNull();
  });
});
