/** @jest-environment jsdom */
import * as actions from "@/actions/account/account";
import {
  useDeviceList,
  useNotificationSettingsForm,
  usePasswordForm,
  useRememberKycProduct,
  useStatementDownload,
  useTwoFactor,
} from "@/hooks/account/useAccountScreens";
import { KYC_RETURN_KEY } from "@/lib/account/account";
import { act, renderHook } from "@/test/render-hook";

const router = { push: jest.fn(), replace: jest.fn(), refresh: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));
jest.mock("@/actions/account/account", () => ({
  changePassword: jest.fn(),
  confirmTwoFactorChange: jest.fn(),
  getStatementLink: jest.fn(),
  removeDevice: jest.fn(),
  saveNotificationSettings: jest.fn(),
  startTwoFactorChange: jest.fn(),
}));

const fail = (code: string, message: string, fields?: Record<string, string>) => ({ ok: false as const, error: { code, message, ...(fields ? { fields } : {}) } });
const submitEvent = () => ({ preventDefault: jest.fn() }) as never;
const all = { email: { investments: true, wallet: true, watchlist: true, companyUpdates: true } };

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
});

describe("useNotificationSettingsForm", () => {
  it("saves each switch, and moves it back on an error", async () => {
    const { result } = renderHook(() => useNotificationSettingsForm(all));
    const off = { email: { ...all.email, wallet: false } };
    jest.mocked(actions.saveNotificationSettings).mockResolvedValueOnce({ ok: true, data: off });
    await act(() => result.current.toggle("wallet"));
    expect(actions.saveNotificationSettings).toHaveBeenLastCalledWith(off);
    expect(result.current).toMatchObject({ settings: off, saved: true, saving: null });

    jest.mocked(actions.saveNotificationSettings).mockResolvedValueOnce(fail("validation_failed", "Not allowed."));
    await act(() => result.current.toggle("watchlist"));
    expect(result.current).toMatchObject({ settings: off, saved: false, error: "Not allowed." });

    jest.mocked(actions.saveNotificationSettings).mockResolvedValueOnce(fail("timeout", "Timed out."));
    await act(() => result.current.toggle("watchlist"));
    expect(result.current.error).toBe("We couldn't save that. Try again.");
  });
});

describe("useStatementDownload", () => {
  it("opens the link, or says why not", async () => {
    const assign = jest.fn();
    Object.defineProperty(window, "location", { value: { ...window.location, assign }, writable: true });
    const { result } = renderHook(() => useStatementDownload());
    jest.mocked(actions.getStatementLink).mockResolvedValueOnce(fail("not_found", "Gone."));
    await act(() => result.current.download("st_1"));
    expect(result.current).toMatchObject({ error: "Gone.", busyId: null });
    jest.mocked(actions.getStatementLink).mockResolvedValueOnce({ ok: true, data: { url: "https://files.example/st_1.pdf", expiresAt: "2026-12-01T15:05:00Z" } });
    await act(() => result.current.download("st_1"));
    expect(assign).toHaveBeenCalledWith("https://files.example/st_1.pdf");
  });
});

describe("useDeviceList", () => {
  const me = { id: "d1", name: "Chrome on Android", location: "Dhaka", lastActiveAt: "2026-12-01T15:00:00Z", current: true };
  const other = { id: "d2", name: "Safari on iPhone", location: null, lastActiveAt: "2026-11-30T09:00:00Z", current: false };

  it("signs a device out after asking, treating 'already gone' as done", async () => {
    const { result } = renderHook(() => useDeviceList([other, me]));
    expect(result.current.devices.map((d) => d.id)).toEqual(["d1", "d2"]);
    act(() => result.current.askRemove(other));
    act(() => result.current.keep());
    expect(result.current.removing).toBeNull();
    await act(() => result.current.confirmRemove());
    expect(actions.removeDevice).not.toHaveBeenCalled();

    act(() => result.current.askRemove(other));
    jest.mocked(actions.removeDevice).mockResolvedValueOnce(fail("server_error", "Down."));
    await act(() => result.current.confirmRemove());
    expect(result.current).toMatchObject({ error: "Down." });
    expect(result.current.devices).toHaveLength(2);

    jest.mocked(actions.removeDevice).mockResolvedValueOnce(fail("not_found", "Gone."));
    await act(() => result.current.confirmRemove());
    expect(result.current.devices.map((d) => d.id)).toEqual(["d1"]);
    expect(result.current.removing).toBeNull();
  });
});

describe("useTwoFactor", () => {
  it("turns it on with a fresh code", async () => {
    const { result } = renderHook(() => useTwoFactor(false));
    jest.mocked(actions.startTwoFactorChange).mockResolvedValueOnce(fail("rate_limited", "Wait a minute."));
    await act(() => result.current.begin());
    expect(result.current).toMatchObject({ error: "Wait a minute.", askingCode: false });

    jest.mocked(actions.startTwoFactorChange).mockResolvedValueOnce({ ok: true, data: { id: "tfa_1" } });
    await act(() => result.current.begin());
    expect(actions.startTwoFactorChange).toHaveBeenLastCalledWith(true);
    expect(result.current).toMatchObject({ askingCode: true, pendingId: "tfa_1", error: null });

    jest.mocked(actions.confirmTwoFactorChange).mockResolvedValueOnce(fail("invalid_otp", "Wrong code."));
    await act(() => result.current.submitCode("111111"));
    expect(result.current.codeError).toBe("Wrong code.");

    jest.mocked(actions.confirmTwoFactorChange).mockResolvedValueOnce({ ok: true, data: { twoFactorEnabled: true } });
    await act(() => result.current.submitCode("123456"));
    expect(actions.confirmTwoFactorChange).toHaveBeenLastCalledWith("tfa_1", "123456");
    expect(result.current).toMatchObject({ enabled: true, askingCode: false });
    expect(result.current.done).toMatch(/is on/);
    expect(router.refresh).toHaveBeenCalled();
  });

  it("turns it off, and can be cancelled", async () => {
    const { result } = renderHook(() => useTwoFactor(true));
    await act(() => result.current.submitCode("123456"));
    expect(actions.confirmTwoFactorChange).not.toHaveBeenCalled();
    jest.mocked(actions.startTwoFactorChange).mockResolvedValue({ ok: true, data: { id: "tfa_2" } });
    await act(() => result.current.begin());
    expect(actions.startTwoFactorChange).toHaveBeenLastCalledWith(false);
    act(() => result.current.cancel());
    expect(result.current.askingCode).toBe(false);
    await act(() => result.current.begin());
    jest.mocked(actions.confirmTwoFactorChange).mockResolvedValueOnce({ ok: true, data: { twoFactorEnabled: false } });
    await act(() => result.current.submitCode("123456"));
    expect(result.current).toMatchObject({ enabled: false, done: "Two-step sign-in is off." });
  });
});

describe("usePasswordForm", () => {
  it("checks the fields, shows the API's answer, and clears on success", async () => {
    const { result } = renderHook(() => usePasswordForm());
    await act(() => result.current.submit(submitEvent()));
    expect(result.current.fields).toMatchObject({ currentPassword: expect.any(String), newPassword: expect.any(String) });

    act(() => {
      result.current.setCurrent("Same-pass1");
      result.current.setNext("Same-pass1");
    });
    await act(() => result.current.submit(submitEvent()));
    expect(result.current.fields.newPassword).toMatch(/haven't used/);
    expect(actions.changePassword).not.toHaveBeenCalled();

    act(() => result.current.setNext("New-pass22"));
    expect(result.current.rules.every((r) => r.ok)).toBe(true);
    jest.mocked(actions.changePassword).mockResolvedValueOnce(fail("wrong_password", "That isn't your current password.", { currentPassword: "That isn't your current password." }));
    await act(() => result.current.submit(submitEvent()));
    expect(result.current).toMatchObject({ fields: { currentPassword: "That isn't your current password." }, error: null });

    jest.mocked(actions.changePassword).mockResolvedValueOnce(fail("server_error", "Down."));
    await act(() => result.current.submit(submitEvent()));
    expect(result.current.error).toBe("Down.");

    jest.mocked(actions.changePassword).mockResolvedValueOnce({ ok: true, data: null });
    await act(() => result.current.submit(submitEvent()));
    expect(actions.changePassword).toHaveBeenLastCalledWith("Same-pass1", "New-pass22");
    expect(result.current).toMatchObject({ done: true, current: "", next: "" });

    act(() => result.current.toggleShow());
    expect(result.current.show).toBe(true);
  });
});

describe("useRememberKycProduct", () => {
  it("remembers a safe product slug only", () => {
    renderHook(() => useRememberKycProduct("../admin"));
    expect(localStorage.getItem(KYC_RETURN_KEY)).toBeNull();
    renderHook(() => useRememberKycProduct("tea-co"));
    expect(localStorage.getItem(KYC_RETURN_KEY)).toBe("tea-co");
  });

  it("copes with storage that throws", () => {
    const set = jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    expect(() => renderHook(() => useRememberKycProduct("tea-co"))).not.toThrow();
    set.mockRestore();
  });
});
