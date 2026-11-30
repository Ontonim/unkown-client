import { requestPasswordReset, resetPassword } from "@/actions/auth/password";
import { apiMock, useApiMock } from "@/test/api-mock";

jest.mock("@/actions/universal-api");

describe("requestPasswordReset", () => {
  useApiMock();

  it("rejects a bad email before calling the API", async () => {
    await expect(requestPasswordReset("nope")).resolves.toMatchObject({ ok: false, error: { fields: { email: expect.any(String) } } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("posts a normalised email", async () => {
    apiMock.succeedsWith(null, 204);
    await expect(requestPasswordReset(" Amina@Example.com ")).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/auth/password/forgot",
      method: "POST",
      data: { email: "amina@example.com" },
    });
  });

  it("passes API errors through", async () => {
    apiMock.failsWith({ code: "rate_limited" }, 429);
    await expect(requestPasswordReset("amina@example.com")).resolves.toMatchObject({ ok: false, error: { code: "rate_limited" } });
  });
});

describe("resetPassword", () => {
  useApiMock();

  it("rejects a missing token", async () => {
    await expect(resetPassword("", "Password1")).resolves.toMatchObject({ ok: false, error: { code: "token_invalid" } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("rejects a weak password", async () => {
    await expect(resetPassword("tok", "password")).resolves.toMatchObject({ ok: false, error: { fields: { password: expect.any(String) } } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("posts the token and new password", async () => {
    apiMock.succeedsWith(null, 204);
    await expect(resetPassword("tok", "Password1")).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/auth/password/reset",
      method: "POST",
      data: { token: "tok", password: "Password1" },
    });
  });

  it("passes an expired-link error through", async () => {
    apiMock.failsWith({ code: "token_expired", message: "This link has expired." }, 400);
    await expect(resetPassword("tok", "Password1")).resolves.toMatchObject({ ok: false, error: { code: "token_expired" } });
  });
});
