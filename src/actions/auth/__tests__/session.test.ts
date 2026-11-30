import { getCurrentUser } from "@/actions/auth/session";
import { isApiConfigured } from "@/lib/api/config";
import { clearSession, readSession } from "@/lib/api/cookies";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeApiUser, makeUser } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/cookies");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

describe("getCurrentUser", () => {
  useApiMock();
  beforeEach(() => {
    jest.mocked(clearSession).mockReset();
    jest.mocked(readSession).mockResolvedValue("tok");
    jest.mocked(isApiConfigured).mockReturnValue(true);
  });

  it("is null without a session, and asks the API nothing", async () => {
    jest.mocked(readSession).mockResolvedValue(null);
    await expect(getCurrentUser()).resolves.toBeNull();
    expect(apiMock.callCount()).toBe(0);
  });

  it("is null when no API is connected", async () => {
    jest.mocked(isApiConfigured).mockReturnValue(false);
    await expect(getCurrentUser()).resolves.toBeNull();
    expect(apiMock.callCount()).toBe(0);
  });

  it.each([
    ["wrapped in { user }", { user: makeApiUser() }],
    ["returned directly", makeApiUser()],
  ])("returns the user from GET /me when it is %s", async (_, body) => {
    apiMock.succeedsWith(body);
    await expect(getCurrentUser()).resolves.toEqual(makeUser());
    expect(apiMock.lastCall()).toEqual({ endpoint: "/me" });
  });

  it("drops a stale cookie on 401", async () => {
    apiMock.failsWith({ code: "unauthenticated" }, 401);
    await expect(getCurrentUser()).resolves.toBeNull();
    expect(clearSession).toHaveBeenCalled();
  });

  it("keeps the cookie on other errors", async () => {
    apiMock.failsWith({ code: "server_error" }, 500);
    await expect(getCurrentUser()).resolves.toBeNull();
    expect(clearSession).not.toHaveBeenCalled();
  });
});
