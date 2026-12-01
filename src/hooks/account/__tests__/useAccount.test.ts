/** @jest-environment jsdom */
import * as actions from "@/actions/account/account";
import {
  useChangePassword,
  useConfirmTwoFactorChange,
  useRemoveDevice,
  useSaveNotificationSettings,
  useStartTwoFactorChange,
  useStatementLink,
} from "@/hooks/account/useAccount";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/account/account", () => ({
  changePassword: jest.fn(async () => ({ ok: true, data: null })),
  confirmTwoFactorChange: jest.fn(async () => ({ ok: true, data: { twoFactorEnabled: true } })),
  getStatementLink: jest.fn(async () => ({ ok: true, data: { url: "https://x", expiresAt: "2026-12-01T00:00:00Z" } })),
  removeDevice: jest.fn(async () => ({ ok: true, data: null })),
  saveNotificationSettings: jest.fn(async () => ({ ok: true, data: { email: {} } })),
  startTwoFactorChange: jest.fn(async () => ({ ok: true, data: { id: "t" } })),
}));

describe("account API hooks", () => {
  it("pass each call through to its server action", async () => {
    const settings = { email: { investments: true, wallet: true, watchlist: true, companyUpdates: true } };
    const calls: Array<[() => Promise<unknown>, jest.Mock, unknown[]]> = [];
    const save = renderHook(() => useSaveNotificationSettings());
    calls.push([() => save.result.current.save(settings), jest.mocked(actions.saveNotificationSettings) as never, [settings]]);
    const link = renderHook(() => useStatementLink());
    calls.push([() => link.result.current.getLink("st_1"), jest.mocked(actions.getStatementLink) as never, ["st_1"]]);
    const remove = renderHook(() => useRemoveDevice());
    calls.push([() => remove.result.current.remove("d2"), jest.mocked(actions.removeDevice) as never, ["d2"]]);
    const start = renderHook(() => useStartTwoFactorChange());
    calls.push([() => start.result.current.start(true), jest.mocked(actions.startTwoFactorChange) as never, [true]]);
    const confirm = renderHook(() => useConfirmTwoFactorChange());
    calls.push([() => confirm.result.current.confirm("t", "123456"), jest.mocked(actions.confirmTwoFactorChange) as never, ["t", "123456"]]);
    const change = renderHook(() => useChangePassword());
    calls.push([() => change.result.current.change("a", "b"), jest.mocked(actions.changePassword) as never, ["a", "b"]]);

    for (const [call, action, args] of calls) {
      await act(async () => {
        await call();
      });
      expect(action).toHaveBeenCalledWith(...args);
    }
  });
});
