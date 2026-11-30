import {
  clearPendingMobile,
  clearSession,
  readPendingMobile,
  readRefreshToken,
  readSession,
  savePendingMobile,
  saveTokens,
} from "@/lib/api/cookies";
import { ACCESS_COOKIE, PENDING_MOBILE_COOKIE, REFRESH_COOKIE, REMEMBER_COOKIE } from "@/lib/api/config";
import { createCookieStore } from "@/test/next-mocks";

const store = createCookieStore();
jest.mock("next/headers", () => ({ cookies: async () => store }));

const tokens = { accessToken: "acc", refreshToken: "ref", expiresIn: 900 };

describe("session cookies", () => {
  beforeEach(() => store.reset());

  it("reads the access and refresh tokens, or null when signed out", async () => {
    await expect(readSession()).resolves.toBeNull();
    await expect(readRefreshToken()).resolves.toBeNull();
    store.reset({ [ACCESS_COOKIE]: "acc", [REFRESH_COOKIE]: "ref" });
    await expect(readSession()).resolves.toBe("acc");
    await expect(readRefreshToken()).resolves.toBe("ref");
  });

  it("saves both tokens as HttpOnly cookies", async () => {
    await saveTokens(tokens, false);
    expect(store.__setCalls.map((c) => c.name)).toEqual([ACCESS_COOKIE, REFRESH_COOKIE]);
    for (const call of store.__setCalls) expect(call.options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
  });

  it("remembers the device when asked", async () => {
    await saveTokens(tokens, true);
    expect(store.has(REMEMBER_COOKIE)).toBe(true);
  });

  it("clears every session cookie", async () => {
    store.reset({ [ACCESS_COOKIE]: "a", [REFRESH_COOKIE]: "r", [REMEMBER_COOKIE]: "1", other: "x" });
    await clearSession();
    expect([...store.__jar.keys()]).toEqual(["other"]);
  });
});

describe("pending mobile cookie", () => {
  beforeEach(() => store.reset());

  it("keeps the number for half an hour, HttpOnly", async () => {
    await savePendingMobile("+8801712345678");
    expect(store.__setCalls).toEqual([
      {
        name: PENDING_MOBILE_COOKIE,
        value: "+8801712345678",
        options: expect.objectContaining({ httpOnly: true, maxAge: 1800 }),
      },
    ]);
    await expect(readPendingMobile()).resolves.toBe("+8801712345678");
  });

  it("is null when there is none, and can be cleared", async () => {
    await expect(readPendingMobile()).resolves.toBeNull();
    store.reset({ [PENDING_MOBILE_COOKIE]: "+8801712345678" });
    await clearPendingMobile();
    expect(store.has(PENDING_MOBILE_COOKIE)).toBe(false);
  });
});
