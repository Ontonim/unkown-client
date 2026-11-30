/** @jest-environment jsdom */
import { OTP_LENGTH, clearPending, parsePending, readPendingRaw, savePending } from "@/lib/auth/otp";
import type { PendingRegistration } from "@/types/auth";

const pending: PendingRegistration = {
  publicId: "4829175036",
  maskedPhone: "+880*******678",
  codeLength: 6,
  resendAvailableAt: "2026-01-01T00:01:00.000Z",
  devCode: null,
};

describe("pending registration storage", () => {
  afterEach(() => sessionStorage.clear());

  it("round-trips through sessionStorage", () => {
    savePending(pending);
    expect(parsePending(readPendingRaw())).toEqual(pending);
  });

  it("is gone after clearPending", () => {
    savePending(pending);
    clearPending();
    expect(readPendingRaw()).toBeNull();
  });

  it("never stores a password or full phone number", () => {
    savePending(pending);
    const raw = readPendingRaw() ?? "";
    expect(raw).not.toMatch(/password/i);
    expect(raw).not.toContain("1712345678");
  });
});

describe("parsePending", () => {
  it("returns null for nothing stored", () => {
    expect(parsePending(null)).toBeNull();
  });

  it("returns null for broken JSON", () => {
    expect(parsePending("{not json")).toBeNull();
  });

  it("returns null without an account number or masked phone", () => {
    expect(parsePending(JSON.stringify({ maskedPhone: "x" }))).toBeNull();
    expect(parsePending(JSON.stringify({ publicId: "4829175036" }))).toBeNull();
  });

  it("keeps a test code only when it is a string", () => {
    const base = { publicId: "4829175036", maskedPhone: "x" };
    expect(parsePending(JSON.stringify({ ...base, devCode: "482913" }))?.devCode).toBe("482913");
    expect(parsePending(JSON.stringify({ ...base, devCode: 482913 }))?.devCode).toBeNull();
  });

  it("fills in the code length and resend time when missing", () => {
    jest.useFakeTimers().setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
    const parsed = parsePending(JSON.stringify({ publicId: "4829175036", maskedPhone: "+880*******678" }));
    expect(parsed).toEqual({
      publicId: "4829175036",
      maskedPhone: "+880*******678",
      codeLength: OTP_LENGTH,
      resendAvailableAt: "2026-01-01T00:00:00.000Z",
      devCode: null,
    });
    jest.useRealTimers();
  });
});
