import { isApiConfigured } from "@/lib/api/config";
import { readSession } from "@/lib/api/cookies";
import { getKyc, getUnreadCount, getViewer, getWalletSummary } from "@/lib/api/investor-data";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeApiUser, makeKycState, makeUser, makeWalletSummary } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/cookies");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

describe("investor data", () => {
  useApiMock();
  let log: jest.SpyInstance;
  beforeEach(() => {
    jest.mocked(readSession).mockResolvedValue("tok");
    jest.mocked(isApiConfigured).mockReturnValue(true);
    log = jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  describe("getViewer", () => {
    it("is signed out without a session cookie, and asks the API nothing", async () => {
      jest.mocked(readSession).mockResolvedValue(null);
      await expect(getViewer()).resolves.toEqual({ state: "signed_out" });
      expect(apiMock.callCount()).toBe(0);
    });

    it("is unavailable, not signed out, when no API is connected", async () => {
      jest.mocked(isApiConfigured).mockReturnValue(false);
      await expect(getViewer()).resolves.toMatchObject({ state: "unavailable", error: { code: "api_not_configured" } });
    });

    it("is signed in with the user from GET /me", async () => {
      apiMock.succeedsWith(makeApiUser());
      await expect(getViewer()).resolves.toEqual({ state: "signed_in", user: makeUser() });
      expect(apiMock.lastCall()).toEqual({ endpoint: "/me" });
    });

    it("is signed out when the API rejects the session", async () => {
      apiMock.failsWith({ code: "unauthenticated" }, 401);
      await expect(getViewer()).resolves.toEqual({ state: "signed_out" });
    });

    it("is unavailable on any other error", async () => {
      apiMock.failsWith({ code: "server_error" }, 500);
      await expect(getViewer()).resolves.toMatchObject({ state: "unavailable", error: { code: "server_error" } });
    });

    it("is unavailable when GET /me breaks the contract", async () => {
      apiMock.succeedsWith({ user: { id: "u" } });
      await expect(getViewer()).resolves.toMatchObject({ state: "unavailable", error: { code: "contract_mismatch" } });
    });
  });

  describe("getWalletSummary", () => {
    it("reads GET /wallet/summary", async () => {
      apiMock.succeedsWith(makeWalletSummary());
      await expect(getWalletSummary()).resolves.toMatchObject({ ok: true, data: makeWalletSummary() });
      expect(apiMock.lastCall()).toEqual({ endpoint: "/wallet/summary" });
    });

    it("never makes up a balance: a bad shape is an error", async () => {
      apiMock.succeedsWith({ ...makeWalletSummary(), totalCents: "6482.40" });
      await expect(getWalletSummary()).resolves.toMatchObject({ ok: false, error: { code: "contract_mismatch" } });
    });

    it("reports a missing API instead of calling it", async () => {
      jest.mocked(isApiConfigured).mockReturnValue(false);
      await expect(getWalletSummary()).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
      expect(apiMock.callCount()).toBe(0);
    });
  });

  describe("getUnreadCount", () => {
    it("reads GET /notifications/unread-count", async () => {
      apiMock.succeedsWith({ count: 4 });
      await expect(getUnreadCount()).resolves.toMatchObject({ ok: true, data: { count: 4 } });
      expect(apiMock.lastCall()).toEqual({ endpoint: "/notifications/unread-count" });
    });
  });

  describe("getKyc", () => {
    it("reads GET /kyc", async () => {
      apiMock.succeedsWith(makeKycState());
      await expect(getKyc()).resolves.toMatchObject({ ok: true, data: makeKycState() });
      expect(apiMock.lastCall()).toEqual({ endpoint: "/kyc" });
    });
  });
});
