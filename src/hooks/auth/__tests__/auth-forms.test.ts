/** @jest-environment jsdom */
import { signIn, verifyLoginCode } from "@/actions/auth/login";
import { registerInvestor, resendRegistrationCode, verifyRegistrationCode } from "@/actions/auth/register";
import { useLoginForm } from "@/hooks/auth/useLoginForm";
import { useRegisterForm } from "@/hooks/auth/useRegisterForm";
import { usePendingRegistration, usePhoneCode } from "@/hooks/auth/useVerifyPhoneForm";
import { savePending } from "@/lib/auth/otp";
import type { PendingRegistration } from "@/types/auth";
import { makeUser } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

const router = { push: jest.fn(), replace: jest.fn(), refresh: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));
jest.mock("@/actions/auth/login", () => ({ signIn: jest.fn(), verifyLoginCode: jest.fn() }));
jest.mock("@/actions/auth/register", () => ({
  registerInvestor: jest.fn(),
  verifyRegistrationCode: jest.fn(),
  resendRegistrationCode: jest.fn(),
}));

const submitEvent = () => ({ preventDefault: jest.fn() }) as never;

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
});

describe("useLoginForm", () => {
  afterEach(() => jest.useRealTimers());

  it("asks for the SMS code when two-step sign-in is on, then signs in", async () => {
    jest.useFakeTimers();
    jest.mocked(signIn).mockResolvedValue({ ok: true, data: { challengeId: "ch_1", phoneHint: "+880 •••• ••78" } });
    const { result } = renderHook(() => useLoginForm("/app/wallet"));
    act(() => {
      result.current.setUsername("amina");
      result.current.setPassword("Password1");
    });
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.challenge).toEqual({ challengeId: "ch_1", phoneHint: "+880 •••• ••78" });
    expect(result.current.signedIn).toBe(false);

    jest.mocked(verifyLoginCode).mockResolvedValueOnce({ ok: false, error: { code: "invalid_otp", message: "Wrong code." } });
    await act(() => result.current.submitCode("111111"));
    expect(result.current.codeError).toBe("Wrong code.");

    act(() => result.current.backToPassword());
    expect(result.current).toMatchObject({ challenge: null, codeError: null });
    await act(() => result.current.submitCode("123456"));
    expect(verifyLoginCode).toHaveBeenCalledTimes(1);

    await act(() => result.current.handleSubmit(submitEvent()));
    jest.mocked(verifyLoginCode).mockResolvedValueOnce({ ok: true, data: makeUser() });
    await act(() => result.current.submitCode("123456"));
    expect(verifyLoginCode).toHaveBeenLastCalledWith("ch_1", "123456", true);
    expect(result.current.signedIn).toBe(true);
    act(() => jest.advanceTimersByTime(900));
    expect(router.push).toHaveBeenCalledWith("/app/wallet");
  });

  it("asks for both fields before signing in", async () => {
    const { result } = renderHook(() => useLoginForm());
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.error).toBe("Enter your username or mobile number, and your password.");
    expect(signIn).not.toHaveBeenCalled();
  });

  it("signs in and goes to the page they wanted, same-site only", async () => {
    jest.useFakeTimers();
    jest.mocked(signIn).mockResolvedValue({ ok: true, data: makeUser() });
    for (const [redirect, target] of [
      ["/app/wallet", "/app/wallet"],
      ["//evil.example", "/app"],
    ]) {
      router.push.mockClear();
      const { result } = renderHook(() => useLoginForm(redirect));
      act(() => {
        result.current.setUsername("amina");
        result.current.setPassword("Secret123");
        result.current.setRemember(false);
        result.current.toggleShowPassword();
      });
      expect(result.current.showPassword).toBe(true);
      await act(() => result.current.handleSubmit(submitEvent()));
      expect(signIn).toHaveBeenLastCalledWith({ username: "amina", password: "Secret123", remember: false });
      expect(result.current.signedIn).toBe(true);
      act(() => jest.advanceTimersByTime(900));
      expect(router.push).toHaveBeenCalledWith(target);
    }
    expect(router.refresh).toHaveBeenCalled();
  });

  it("shows why sign-in failed", async () => {
    jest.mocked(signIn).mockResolvedValue({ ok: false, error: { code: "invalid_credentials", message: "Wrong username or password." } });
    const { result } = renderHook(() => useLoginForm());
    act(() => {
      result.current.setUsername("amina");
      result.current.setPassword("x");
      result.current.setShowPassword(true);
    });
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.error).toBe("Wrong username or password.");
  });
});

describe("useRegisterForm", () => {
  const good = { username: "amina_r", mobile: "01712345678", password: "Secret123", confirmPassword: "Secret123", eligible: true, terms: true };

  const fill = (result: { current: ReturnType<typeof useRegisterForm> }, values: Partial<typeof good>) =>
    act(() => {
      for (const [k, v] of Object.entries(values)) result.current.set(k as keyof typeof good, v as never);
    });

  it.each([
    [{}, /complete every field/],
    [{ ...good, username: "a" }, /username/],
    [{ ...good, mobile: "123" }, /Bangladesh mobile/],
    [{ ...good, password: "short", confirmPassword: "short" }, /three rules/],
    [{ ...good, confirmPassword: "Secret124" }, /don't match/],
    [{ ...good, terms: false }, /both statements/],
  ])("refuses %p", async (values, message) => {
    const { result } = renderHook(() => useRegisterForm());
    fill(result, values);
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.error).toMatch(message);
    expect(registerInvestor).not.toHaveBeenCalled();
  });

  it("registers, keeps the pending sign-up and moves to the code page", async () => {
    jest.mocked(registerInvestor).mockResolvedValue({
      ok: true,
      data: { publicId: "p1", phone: { masked: "+880*****678", codeLength: 6, expiresAt: "", resendAvailableAt: "", devCode: null } },
    });
    const { result } = renderHook(() => useRegisterForm());
    fill(result, good);
    expect(result.current.strength).toBe(3);
    act(() => result.current.toggleShowPassword());
    expect(result.current.showPassword).toBe(true);
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(router.push).toHaveBeenCalledWith("/register/verify");
  });

  it("puts the API's field errors on the form, and clears one as it is edited", async () => {
    jest.mocked(registerInvestor).mockResolvedValue({ ok: false, error: { code: "validation_failed", message: "Taken.", fields: { username: "Taken." } } });
    const { result } = renderHook(() => useRegisterForm());
    fill(result, good);
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.fieldErrors).toEqual({ username: "Taken." });
    fill(result, { mobile: "01712345679" });
    expect(result.current.fieldErrors).toEqual({ username: "Taken." });
    fill(result, { username: "amina_r2" });
    expect(result.current.fieldErrors).toEqual({});
  });
});

describe("usePendingRegistration", () => {
  it("reads the sign-up waiting for its code, and finishes", () => {
    savePending({ publicId: "p1", maskedPhone: "+880*****678", codeLength: 6, resendAvailableAt: "", devCode: null });
    const { result } = renderHook(() => usePendingRegistration());
    expect(result.current.pending).toMatchObject({ publicId: "p1" });
    act(() => result.current.finish());
    expect(result.current.done).toBe(true);
  });

  it("is empty when nothing is waiting", () => {
    const { result } = renderHook(() => usePendingRegistration());
    expect(result.current.pending).toBeNull();
  });
});

describe("usePhoneCode", () => {
  const pending: PendingRegistration = {
    publicId: "p1",
    maskedPhone: "+880*****678",
    codeLength: 6,
    resendAvailableAt: new Date(Date.now() + 60_000).toISOString(),
    devCode: "111111",
  };

  beforeEach(() => {
    window.requestAnimationFrame = (cb) => {
      cb(0);
      return 0;
    };
  });

  it("checks a full code at once and finishes once verified", async () => {
    jest.mocked(verifyRegistrationCode).mockResolvedValue({ ok: true, data: makeUser() });
    const onDone = jest.fn();
    const { result, unmount } = renderHook(() => usePhoneCode(pending, onDone));
    expect(result.current.wait).toBeGreaterThan(50);

    act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.error).toMatch(/6-digit code/);

    await act(async () => result.current.onCodeChange("123"));
    expect(verifyRegistrationCode).not.toHaveBeenCalled();
    await act(async () => result.current.onCodeChange("123456"));
    expect(verifyRegistrationCode).toHaveBeenCalledWith("123456");
    expect(result.current.verified).toBe(true);

    act(() => result.current.onSubmit(submitEvent()));
    expect(onDone).toHaveBeenCalled();
    expect(router.refresh).toHaveBeenCalled();
    unmount();
  });

  it.each([
    ["otp_expired", /expired/],
    ["otp_attempts", /Too many/],
    ["already_verified", /already confirmed/],
    ["registration_not_found", /Gone/],
  ])("explains %s and clears the boxes", async (code, message) => {
    jest.mocked(verifyRegistrationCode).mockResolvedValue({ ok: false, error: { code, message: "Gone." } });
    const { result } = renderHook(() => usePhoneCode({ ...pending, codeLength: 0, resendAvailableAt: "" }, jest.fn()));
    await act(async () => result.current.onCodeChange("123456"));
    expect(result.current).toMatchObject({ code: "", codeStatus: "error" });
    expect(result.current.message).toMatch(message);
    // A partial new attempt keeps the message on screen.
    act(() => result.current.onCodeChange("1"));
    expect(result.current.message).toMatch(message);
  });

  it("sends a new code, or says why it couldn't", async () => {
    jest.mocked(resendRegistrationCode).mockResolvedValueOnce({
      ok: true,
      data: { masked: "x", codeLength: 6, expiresAt: "", resendAvailableAt: "", devCode: "222222" },
    });
    const { result } = renderHook(() => usePhoneCode(pending, jest.fn()));
    await act(() => result.current.resend());
    expect(result.current).toMatchObject({ devCode: "222222", message: expect.stringMatching(/New code sent/) });

    jest.mocked(resendRegistrationCode).mockResolvedValueOnce({
      ok: false,
      error: { code: "registration_not_found", message: "Start again.", retryAfterSeconds: 30 },
    });
    await act(() => result.current.resend());
    expect(result.current).toMatchObject({ restart: true, message: "Start again." });

    jest.mocked(resendRegistrationCode).mockResolvedValueOnce({ ok: false, error: { code: "rate_limited", message: "Wait." } });
    await act(() => result.current.resend());
    expect(result.current.message).toBe("Wait.");
  });
});
