/** @jest-environment jsdom */
import { resendRegistrationCode, verifyRegistrationCode } from "@/actions/auth/register";
import { usePhoneVerification } from "@/hooks/auth/usePhoneVerification";
import { makeUser } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/auth/register", () => ({ verifyRegistrationCode: jest.fn(), resendRegistrationCode: jest.fn() }));
const mockedVerify = jest.mocked(verifyRegistrationCode);
const mockedResend = jest.mocked(resendRegistrationCode);

describe("usePhoneVerification", () => {
  beforeEach(() => {
    mockedVerify.mockReset().mockResolvedValue({ ok: true, data: makeUser() });
    mockedResend.mockReset().mockResolvedValue({
      ok: true,
      data: { masked: "x", codeLength: 6, expiresAt: "", resendAvailableAt: "", devCode: null },
    });
  });

  it("checks the code (the server knows the pending number)", async () => {
    const { result } = renderHook(() => usePhoneVerification("+880*******678"));
    await act(async () => {
      await expect(result.current.verify("123456")).resolves.toEqual({ ok: true, data: makeUser() });
    });
    expect(mockedVerify).toHaveBeenCalledWith("123456");
  });

  it("asks for a new code, keeping the masked number for display", async () => {
    const { result } = renderHook(() => usePhoneVerification("+880*******678"));
    await act(async () => {
      await result.current.resend();
    });
    expect(mockedResend).toHaveBeenCalledWith("+880*******678");
  });

  it("is not busy before or after a call", async () => {
    const { result } = renderHook(() => usePhoneVerification("+880*******678"));
    expect(result.current).toMatchObject({ verifying: false, resending: false });
    await act(async () => {
      await Promise.all([result.current.verify("123456"), result.current.resend()]);
    });
    expect(result.current).toMatchObject({ verifying: false, resending: false });
  });
});
