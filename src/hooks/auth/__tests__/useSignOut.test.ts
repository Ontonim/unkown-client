/** @jest-environment jsdom */
import { signOut } from "@/actions/auth/login";
import { useSignOut } from "@/hooks/auth/useSignOut";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/auth/login", () => ({ signOut: jest.fn() }));

describe("useSignOut", () => {
  it("calls the sign-out action", async () => {
    jest.mocked(signOut).mockResolvedValue({ ok: true, data: null });
    const { result } = renderHook(() => useSignOut());
    await act(async () => {
      await expect(result.current.signOut()).resolves.toEqual({ ok: true, data: null });
    });
    expect(signOut).toHaveBeenCalledTimes(1);
  });
});
