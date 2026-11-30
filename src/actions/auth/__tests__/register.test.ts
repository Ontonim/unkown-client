import { registerInvestor, resendRegistrationCode, verifyRegistrationCode } from "@/actions/auth/register";
import { clearPendingMobile, readPendingMobile, savePendingMobile, saveTokens } from "@/lib/api/cookies";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeTokenBody, makeUser } from "@/test/factories";
import type { RegisterInput } from "@/types/auth";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/cookies");

const NOW = new Date("2026-01-01T00:00:00.000Z");

const input: RegisterInput = {
  username: "  Amina_Rahman ",
  mobile: "01712-345678",
  password: "Password1",
  confirmPassword: "Password1",
  acceptedRiskWarning: true,
  acceptedTerms: true,
};

const registered = {
  publicId: "4829175036",
  username: "amina_rahman",
  role: "USER",
  mobile: "+880*******678",
  otpExpiresInSec: 300,
  resendAfterSec: 60,
  devOtp: "482913",
};

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(NOW);
  jest.mocked(savePendingMobile).mockReset();
  jest.mocked(clearPendingMobile).mockReset();
  jest.mocked(saveTokens).mockReset();
  jest.mocked(readPendingMobile).mockReset().mockResolvedValue("+8801712345678");
});
afterEach(() => jest.useRealTimers());

describe("registerInvestor", () => {
  useApiMock();

  it("flags every bad field before calling the API", async () => {
    const res = await registerInvestor({
      ...input,
      username: "a!",
      mobile: "+44 20 7946 0958",
      password: "short",
      acceptedTerms: false,
    });
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(Object.keys(res.error.fields ?? {}).sort()).toEqual(["acceptedTerms", "mobile", "password", "username"]);
    expect(apiMock.callCount()).toBe(0);
  });

  it("needs the two passwords to match", async () => {
    const res = await registerInvestor({ ...input, confirmPassword: "Password2" });
    expect(res).toMatchObject({ ok: false, error: { fields: { confirmPassword: expect.any(String) } } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("posts a normalised body for an investor account", async () => {
    apiMock.succeedsWith(registered, 201);
    await registerInvestor(input);
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/auth/register",
      method: "POST",
      data: {
        username: "amina_rahman",
        password: "Password1",
        confirmPassword: "Password1",
        mobile: "+8801712345678",
        role: "USER",
      },
    });
  });

  it("keeps the full number server-side and returns the challenge", async () => {
    apiMock.succeedsWith(registered, 201);
    await expect(registerInvestor(input)).resolves.toEqual({
      ok: true,
      data: {
        publicId: "4829175036",
        phone: {
          masked: "+880*******678",
          codeLength: 6,
          expiresAt: "2026-01-01T00:05:00.000Z",
          resendAvailableAt: "2026-01-01T00:01:00.000Z",
          devCode: "482913",
        },
      },
    });
    expect(savePendingMobile).toHaveBeenCalledWith("+8801712345678");
  });

  it("has no test code when the API sends none (production)", async () => {
    const withoutCode: Record<string, unknown> = { ...registered };
    delete withoutCode.devOtp;
    apiMock.succeedsWith(withoutCode, 201);
    const res = await registerInvestor(input);
    expect(res.ok && res.data.phone.devCode).toBeNull();
  });

  it("reports a response without a publicId as a contract mismatch", async () => {
    const log = jest.spyOn(console, "error").mockImplementation(() => {});
    apiMock.succeedsWith({ username: "amina_rahman" }, 201);
    await expect(registerInvestor(input)).resolves.toMatchObject({ ok: false, error: { code: "contract_mismatch" } });
    expect(savePendingMobile).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it.each([
    ["username_taken", "username"],
    ["mobile_taken", "mobile"],
  ])("points %s at its field", async (code, field) => {
    apiMock.failsWith({ code, message: "Taken" }, 409);
    await expect(registerInvestor(input)).resolves.toMatchObject({ ok: false, error: { code, fields: { [field]: expect.any(String) } } });
  });

  it("passes other API errors through", async () => {
    apiMock.failsWith({ code: "rate_limited", message: "Too many registrations from this IP" }, 429);
    await expect(registerInvestor(input)).resolves.toMatchObject({ ok: false, error: { code: "rate_limited" } });
  });
});

describe("verifyRegistrationCode", () => {
  useApiMock();

  it("rejects a code that isn't six digits", async () => {
    await expect(verifyRegistrationCode("12a")).resolves.toMatchObject({ ok: false, error: { fields: { code: expect.any(String) } } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("asks the user to start again when the pending number has gone", async () => {
    jest.mocked(readPendingMobile).mockResolvedValue(null);
    await expect(verifyRegistrationCode("123456")).resolves.toMatchObject({
      ok: false,
      error: { code: "registration_not_found", status: 404 },
    });
    expect(apiMock.callCount()).toBe(0);
  });

  it("posts the number and code, keeps the tokens and returns the user", async () => {
    apiMock.succeedsWith(makeTokenBody());
    await expect(verifyRegistrationCode("123456")).resolves.toEqual({ ok: true, data: makeUser() });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/auth/otp/verify",
      method: "POST",
      data: { mobile: "+8801712345678", code: "123456" },
    });
    expect(saveTokens).toHaveBeenCalledWith(expect.objectContaining({ accessToken: "access.jwt.token" }), true);
    expect(clearPendingMobile).toHaveBeenCalled();
  });

  it("passes a wrong-code error through and keeps the pending number", async () => {
    apiMock.failsWith({ code: "invalid_otp", message: "Invalid OTP. 4 attempt(s) left." });
    await expect(verifyRegistrationCode("123456")).resolves.toMatchObject({ ok: false, error: { code: "invalid_otp" } });
    expect(clearPendingMobile).not.toHaveBeenCalled();
    expect(saveTokens).not.toHaveBeenCalled();
  });
});

describe("resendRegistrationCode", () => {
  useApiMock();

  it("asks the user to start again when the pending number has gone", async () => {
    jest.mocked(readPendingMobile).mockResolvedValue(null);
    await expect(resendRegistrationCode("+880*******678")).resolves.toMatchObject({ ok: false, error: { code: "registration_not_found" } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("posts the pending number and returns the new timings", async () => {
    apiMock.succeedsWith({ message: "If the number is waiting…", otpExpiresInSec: 300, resendAfterSec: 60, devOtp: "115820" });
    await expect(resendRegistrationCode("+880*******678")).resolves.toEqual({
      ok: true,
      data: {
        masked: "+880*******678",
        codeLength: 6,
        expiresAt: "2026-01-01T00:05:00.000Z",
        resendAvailableAt: "2026-01-01T00:01:00.000Z",
        devCode: "115820",
      },
    });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/auth/otp/resend", method: "POST", data: { mobile: "+8801712345678" } });
  });

  it("uses the default timings when the API leaves them out", async () => {
    apiMock.succeedsWith({});
    const res = await resendRegistrationCode("");
    expect(res).toMatchObject({ ok: true, data: { masked: "", resendAvailableAt: "2026-01-01T00:01:00.000Z", devCode: null } });
  });

  it("passes a cooldown error through", async () => {
    apiMock.failsWith({ code: "otp_cooldown", retryAfterSeconds: 42 }, 429);
    await expect(resendRegistrationCode("x")).resolves.toMatchObject({ ok: false, error: { code: "otp_cooldown", retryAfterSeconds: 42 } });
  });
});
