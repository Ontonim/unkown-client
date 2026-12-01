/** @jest-environment jsdom */
import * as actions from "@/actions/notifications/notifications";
import { useLoadNotifications, useMarkRead } from "@/hooks/notifications/useNotifications";
import { useNotificationList } from "@/hooks/notifications/useNotificationScreens";
import { act, renderHook } from "@/test/render-hook";
import type { AppNotification } from "@/types/notifications";

const router = { push: jest.fn(), replace: jest.fn(), refresh: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));
jest.mock("@/actions/notifications/notifications", () => ({ loadNotifications: jest.fn(), markNotificationsRead: jest.fn() }));

const NOW = "2026-12-01T15:00:00.000Z";
const note = (over: Partial<AppNotification> = {}): AppNotification => ({
  id: "ntf_1",
  type: "payout",
  title: "Premium tea blend paid out $1,019.90",
  body: "Profit $20.00, fee $0.10.",
  createdAt: "2026-12-01T14:00:00.000Z",
  readAt: null,
  link: { kind: "investment", id: "inv_8f2c" },
  ...over,
});
const fail = (message: string) => ({ ok: false as const, error: { code: "network_error", message } });
const flush = () => act(async () => {});

beforeEach(() => jest.clearAllMocks());

describe("useNotificationList", () => {
  it("groups by day and counts unread", () => {
    const { result } = renderHook(() =>
      useNotificationList({ data: [note(), note({ id: "b", readAt: NOW, createdAt: "2026-11-20T10:00:00.000Z" })], nextCursor: null }, NOW),
    );
    expect(result.current.unread).toBe(1);
    expect(result.current.groups.map((g) => g.items.length)).toEqual([1, 1]);
  });

  it("opens a notification, marking it read without waiting", async () => {
    jest.mocked(actions.markNotificationsRead).mockResolvedValue({ ok: true, data: null });
    const { result } = renderHook(() => useNotificationList({ data: [note(), note({ id: "x", link: { kind: "none" }, type: "other" })], nextCursor: null }, NOW));
    act(() => result.current.open(result.current.items[0]));
    expect(router.push).toHaveBeenCalledWith("/app/portfolio/inv_8f2c");
    expect(actions.markNotificationsRead).toHaveBeenCalledWith(["ntf_1"]);
    expect(result.current.items[0].readAt).not.toBeNull();
    await flush();
    expect(router.refresh).toHaveBeenCalled();

    // Already read and nowhere to go: nothing happens.
    act(() => result.current.open({ ...result.current.items[1], readAt: NOW }));
    expect(actions.markNotificationsRead).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledTimes(1);
  });

  it("marks all as read, or says why not", async () => {
    const { result } = renderHook(() => useNotificationList({ data: [note(), note({ id: "b" })], nextCursor: null }, NOW));
    jest.mocked(actions.markNotificationsRead).mockResolvedValueOnce(fail("Offline."));
    await act(() => result.current.markAllRead());
    expect(result.current).toMatchObject({ error: "Offline.", unread: 2 });

    jest.mocked(actions.markNotificationsRead).mockResolvedValueOnce({ ok: true, data: null });
    await act(() => result.current.markAllRead());
    expect(actions.markNotificationsRead).toHaveBeenLastCalledWith("all");
    expect(result.current).toMatchObject({ error: null, unread: 0 });
    expect(router.refresh).toHaveBeenCalled();
  });

  it("loads more", async () => {
    const { result } = renderHook(() => useNotificationList({ data: [note()], nextCursor: "c2" }, NOW));
    jest.mocked(actions.loadNotifications).mockResolvedValueOnce(fail("Offline."));
    await act(() => result.current.more());
    expect(result.current.error).toBe("Offline.");
    jest.mocked(actions.loadNotifications).mockResolvedValueOnce({ ok: true, data: { data: [note({ id: "b" })], nextCursor: null } });
    await act(() => result.current.more());
    expect(actions.loadNotifications).toHaveBeenLastCalledWith("c2");
    expect(result.current).toMatchObject({ cursor: null, error: null });
    expect(result.current.items).toHaveLength(2);
    await act(() => result.current.more());
    expect(actions.loadNotifications).toHaveBeenCalledTimes(2);
  });
});

describe("notification API hooks", () => {
  it("pass each call through", async () => {
    jest.mocked(actions.loadNotifications).mockResolvedValue({ ok: true, data: { data: [], nextCursor: null } });
    jest.mocked(actions.markNotificationsRead).mockResolvedValue({ ok: true, data: null });
    const load = renderHook(() => useLoadNotifications());
    await act(() => load.result.current.load("c9"));
    expect(actions.loadNotifications).toHaveBeenCalledWith("c9");
    const mark = renderHook(() => useMarkRead());
    await act(() => mark.result.current.markRead(["a"]));
    expect(actions.markNotificationsRead).toHaveBeenCalledWith(["a"]);
  });
});
