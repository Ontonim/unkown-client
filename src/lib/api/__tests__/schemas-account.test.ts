import { meResponse, tokenResponse, unreadCount, walletSummary } from "@/lib/api/schemas/account";
import { makeApiUser, makeTokenBody, makeUser, makeWalletSummary } from "@/test/factories";

describe("meResponse", () => {
  it("accepts the user on its own or wrapped in { user }", () => {
    expect(meResponse(makeApiUser())).toEqual({ ok: true, value: makeUser() });
    expect(meResponse({ user: makeApiUser() })).toEqual({ ok: true, value: makeUser() });
  });

  it("fills fields the app can live without", () => {
    expect(meResponse({ id: "u1", username: "amina", role: "USER", status: "ACTIVE" })).toEqual({
      ok: true,
      value: { id: "u1", publicId: "", username: "amina", phone: "", role: "USER", status: "ACTIVE", kycStatus: "not_started", twoFactorEnabled: false, createdAt: "" },
    });
  });

  it("reads the identity check status when the API sends one, and an unknown one as pending", () => {
    expect(meResponse(makeApiUser({ kycStatus: "approved" }))).toMatchObject({ ok: true, value: { kycStatus: "approved" } });
    expect(meResponse(makeApiUser({ kycStatus: "in_review" }))).toMatchObject({ ok: true, value: { kycStatus: "pending" } });
    expect(meResponse(makeApiUser({ kycStatus: null }))).toMatchObject({ ok: true, value: { kycStatus: "not_started" } });
  });

  it("reads two-step sign-in when the API sends it", () => {
    expect(meResponse(makeApiUser({ twoFactorEnabled: true }))).toMatchObject({ ok: true, value: { twoFactorEnabled: true } });
  });

  it("reads an unknown role or status as the most limited one", () => {
    expect(meResponse(makeApiUser({ role: "SUPERUSER", status: "LOCKED" }))).toMatchObject({
      ok: true,
      value: { role: "USER", status: "SUSPENDED" },
    });
  });

  it("fails without the fields the app needs", () => {
    expect(meResponse({ id: "u", role: "USER", status: "ACTIVE" })).toMatchObject({ ok: false, path: "$.username" });
    expect(meResponse({ user: { id: "u", role: "USER", status: "ACTIVE" } })).toMatchObject({ ok: false, path: "$.user.username" });
  });
});

describe("tokenResponse", () => {
  it("splits the tokens from the user", () => {
    expect(tokenResponse(makeTokenBody())).toEqual({
      ok: true,
      value: {
        tokens: { accessToken: "access.jwt.token", refreshToken: "refresh-token-0123456789abcdef", expiresIn: 900 },
        user: makeUser(),
      },
    });
  });

  it("assumes 15 minutes when expiresIn is missing", () => {
    const body: Record<string, unknown> = makeTokenBody();
    delete body.expiresIn;
    expect(tokenResponse(body)).toMatchObject({ ok: true, value: { tokens: { expiresIn: 900 } } });
  });

  it("fails without a token", () => {
    expect(tokenResponse(makeTokenBody({ refreshToken: null }))).toMatchObject({ ok: false, path: "$.refreshToken" });
  });
});

describe("walletSummary", () => {
  it("accepts a full summary", () => {
    expect(walletSummary(makeWalletSummary())).toEqual({ ok: true, value: makeWalletSummary() });
  });

  it("rejects an amount sent as a string or with decimals", () => {
    expect(walletSummary({ ...makeWalletSummary(), availableCents: "65000" })).toMatchObject({
      ok: false,
      path: "$.availableCents",
    });
    expect(walletSummary({ ...makeWalletSummary(), availableCents: 650.5 })).toMatchObject({
      ok: false,
      path: "$.availableCents",
    });
  });

  it("requires the next dates to be sent, as a date or null", () => {
    const summary: Record<string, unknown> = { ...makeWalletSummary() };
    delete summary.nextPayoutAt;
    expect(walletSummary(summary)).toMatchObject({ ok: false, path: "$.nextPayoutAt", received: "missing" });
    expect(walletSummary({ ...makeWalletSummary(), nextPayoutAt: null }).ok).toBe(true);
  });
});

describe("unreadCount", () => {
  it("reads the count", () => {
    expect(unreadCount({ count: 3 })).toEqual({ ok: true, value: { count: 3 } });
    expect(unreadCount({ count: null }).ok).toBe(false);
  });
});
