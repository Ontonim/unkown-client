import { loadNotifications, markNotificationsRead } from "@/actions/notifications/notifications";
import { isApiConfigured } from "@/lib/api/config";
import { apiMock, useApiMock } from "@/test/api-mock";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

describe("notification actions", () => {
  useApiMock();
  beforeEach(() => jest.mocked(isApiConfigured).mockReturnValue(true));

  it("loads the next page", async () => {
    apiMock.succeedsWith({ data: [], nextCursor: null });
    await expect(loadNotifications("c2")).resolves.toEqual({ ok: true, data: { data: [], nextCursor: null } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/notifications?cursor=c2" });
    apiMock.failsWith({ code: "network_error", message: "Offline." });
    await expect(loadNotifications("c3")).resolves.toMatchObject({ ok: false, error: { message: "Offline." } });
  });

  it("marks some, or all, as read", async () => {
    apiMock.succeedsWith(undefined, 204);
    await expect(markNotificationsRead(["ntf_1", "ntf_2"])).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/notifications/read", method: "POST", data: { ids: ["ntf_1", "ntf_2"] } });
    await markNotificationsRead("all");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/notifications/read", method: "POST", data: { all: true } });
    apiMock.failsWith({ code: "server_error", message: "Down." }, 500);
    await expect(markNotificationsRead("all")).resolves.toMatchObject({ ok: false, error: { message: "Down." } });
  });

  it("refuses bad input without calling the API", async () => {
    await expect(loadNotifications("")).resolves.toMatchObject({ ok: false, error: { fields: { cursor: expect.any(String) } } });
    await expect(markNotificationsRead([])).resolves.toMatchObject({ ok: false });
    await expect(markNotificationsRead(["../x"])).resolves.toMatchObject({ ok: false });
    await expect(markNotificationsRead("some" as never)).resolves.toMatchObject({ ok: false });
    expect(apiMock.callCount()).toBe(0);
    jest.mocked(isApiConfigured).mockReturnValue(false);
    await expect(markNotificationsRead("all")).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
  });
});
