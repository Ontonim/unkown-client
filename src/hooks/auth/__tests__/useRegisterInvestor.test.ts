/** @jest-environment jsdom */
import { registerInvestor } from "@/actions/auth/register";
import { useRegisterInvestor } from "@/hooks/auth/useRegisterInvestor";
import { parsePending, readPendingRaw } from "@/lib/auth/otp";
import { act, renderHook } from "@/test/render-hook";
import type { RegisterInput } from "@/types/auth";

jest.mock("@/actions/auth/register", () => ({ registerInvestor: jest.fn() }));
const mockedRegister = jest.mocked(registerInvestor);

const input = { username: "amina_rahman" } as RegisterInput;
const phone = {
  masked: "+880*******678",
  codeLength: 6,
  expiresAt: "2026-01-01T00:05:00.000Z",
  resendAvailableAt: "2026-01-01T00:01:00.000Z",
  devCode: "482913",
};

async function register() {
  const { result } = renderHook(() => useRegisterInvestor());
  await act(async () => {
    await result.current.register(input);
  });
}

describe("useRegisterInvestor", () => {
  beforeEach(() => {
    mockedRegister.mockReset();
    sessionStorage.clear();
  });

  it("registers and keeps the pending registration for the verify page", async () => {
    mockedRegister.mockResolvedValue({ ok: true, data: { publicId: "4829175036", phone } });
    await register();

    expect(mockedRegister).toHaveBeenCalledWith(input);
    expect(parsePending(readPendingRaw())).toEqual({
      publicId: "4829175036",
      maskedPhone: phone.masked,
      codeLength: 6,
      resendAvailableAt: phone.resendAvailableAt,
      devCode: "482913",
    });
  });

  it("keeps nothing when registration fails", async () => {
    mockedRegister.mockResolvedValue({ ok: false, error: { code: "username_taken", message: "Taken." } });
    await register();
    expect(readPendingRaw()).toBeNull();
  });
});
