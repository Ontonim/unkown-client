import { isCalendarDate, isoDate } from "@/lib/api/decode";
import { kycState } from "@/lib/api/schemas/kyc";
import { makeKycState } from "@/test/factories";

describe("isoDate", () => {
  it.each([
    ["1990-04-21", true],
    ["2024-02-29", true],
    ["2026-02-29", false],
    ["1990-13-01", false],
    ["21/04/1990", false],
    ["1990-04-21T00:00:00Z", false],
  ])("%p is a calendar date: %p", (input, valid) => {
    expect(isCalendarDate(input)).toBe(valid);
    expect(isoDate(input).ok).toBe(valid);
  });

  it("rejects a non-string", () => {
    expect(isoDate(19900421)).toMatchObject({ ok: false, expected: "date YYYY-MM-DD" });
  });
});

describe("kycState", () => {
  it("accepts a full state, and one with nothing saved yet", () => {
    expect(kycState(makeKycState())).toEqual({ ok: true, value: makeKycState() });
    const empty = makeKycState({ personal: null, address: null, document: null, selfie: null });
    expect(kycState(empty)).toEqual({ ok: true, value: empty });
  });

  it("reads an unknown status as pending and an unknown redo step as document", () => {
    const res = kycState({ ...makeKycState(), status: "escalated", rejection: { reason: "x", redoStep: "video" } });
    expect(res).toMatchObject({ ok: true, value: { status: "pending", rejection: { redoStep: "document" } } });
  });

  it("rejects a date of birth sent as a date-time", () => {
    const state = makeKycState();
    const bad = { ...state, personal: { ...state.personal, dateOfBirth: "1990-04-21T00:00:00Z" } };
    expect(kycState(bad)).toMatchObject({ ok: false, path: "$.personal.dateOfBirth" });
  });

  it("rejects an unknown kind of ID", () => {
    const bad = { ...makeKycState(), document: { type: "library_card", uploadedAt: "2026-11-28T10:00:00Z" } };
    expect(kycState(bad)).toMatchObject({ ok: false, path: "$.document.type" });
  });
});
