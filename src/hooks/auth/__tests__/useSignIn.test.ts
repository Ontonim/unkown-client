/** @jest-environment jsdom */
import { signIn, verifyLoginCode } from "@/actions/auth/login";
import { useSignIn, useVerifyLoginCode } from "@/hooks/auth/useSignIn";
import { makeUser } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";
import type { LoginChallenge } from "@/types/account";
import type { User } from "@/types/auth";
import type { ActionResult } from "@/types/shared";

jest.mock("@/actions/auth/login", () => ({ signIn: jest.fn(), verifyLoginCode: jest.fn() }));
const mockedSignIn = jest.mocked(signIn);

const input = { username: "amina_rahman", password: "Password1", remember: true };

async function signInWith(response: ActionResult<User | LoginChallenge>) {
  mockedSignIn.mockResolvedValue(response);
  const { result } = renderHook(() => useSignIn());
  let res: ActionResult<User | LoginChallenge> | undefined;
  await act(async () => {
    res = await result.current.signIn(input);
  });
  return res;
}

describe("useSignIn", () => {
  beforeEach(() => mockedSignIn.mockReset());

  it("signs in with the form's input", async () => {
    await expect(signInWith({ ok: true, data: makeUser() })).resolves.toEqual({ ok: true, data: makeUser() });
    expect(mockedSignIn).toHaveBeenCalledWith(input);
  });

  it("says how long to wait when the account is locked", async () => {
    const res = await signInWith({ ok: false, error: { code: "account_locked", message: "Locked.", retryAfterSeconds: 540 } });
    expect(res).toMatchObject({ ok: false, error: { code: "account_locked", message: "Too many attempts. Try again in 9 minutes." } });
  });

  it("says how long to wait when rate limited", async () => {
    const res = await signInWith({ ok: false, error: { code: "rate_limited", message: "Slow down.", retryAfterSeconds: 30 } });
    expect(res).toMatchObject({ ok: false, error: { message: "Too many attempts. Try again in 1 minute." } });
  });

  it("keeps the API's message for a lock with no wait time", async () => {
    const res = await signInWith({ ok: false, error: { code: "account_locked", message: "Locked." } });
    expect(res).toMatchObject({ ok: false, error: { message: "Locked." } });
  });

  it("passes other errors through", async () => {
    const error = { code: "invalid_credentials", message: "That username and password don't match." };
    await expect(signInWith({ ok: false, error })).resolves.toEqual({ ok: false, error });
  });
});

describe("useVerifyLoginCode", () => {
  it("passes the code through to its server action", async () => {
    jest.mocked(verifyLoginCode).mockResolvedValue({ ok: true, data: makeUser() });
    const { result } = renderHook(() => useVerifyLoginCode());
    await act(() => result.current.verify("ch_1", "123456", false));
    expect(verifyLoginCode).toHaveBeenCalledWith("ch_1", "123456", false);
  });
});
