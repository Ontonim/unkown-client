import {
  ageOn,
  canEdit,
  checkAddress,
  checkPersonal,
  checkPhoto,
  firstOpenStep,
  isTakingLong,
  MAX_PHOTO_BYTES,
  nextAfter,
  pathFor,
  readyToSubmit,
  stepInfo,
  stepNumber,
  stepPath,
} from "@/lib/kyc/steps";
import { makeKycState } from "@/test/factories";

const empty = makeKycState({ personal: null, address: null, document: null, selfie: null });

describe("step order", () => {
  it("numbers and names the four steps", () => {
    expect([stepNumber("personal"), stepNumber("selfie")]).toEqual([1, 4]);
    expect(stepInfo("document").title).toBe("Your ID");
    expect(stepPath("address")).toBe("/app/account/identity/address");
    expect(pathFor("review")).toBe("/app/account/identity/review");
  });

  it("starts at the first unsaved step", () => {
    expect(firstOpenStep(empty)).toBe("personal");
    expect(firstOpenStep({ ...empty, personal: makeKycState().personal })).toBe("address");
    expect(firstOpenStep(makeKycState())).toBe("review");
  });

  it("sends a rejected check to the step to redo", () => {
    const rejected = makeKycState({ status: "rejected", rejection: { reason: "Blurry", redoStep: "selfie" } });
    expect(firstOpenStep(rejected)).toBe("selfie");
  });

  it("goes on to the next unsaved step, then back to an earlier one, then review", () => {
    const onlyPersonal = { ...empty, personal: makeKycState().personal };
    expect(nextAfter(onlyPersonal, "personal")).toBe("address");

    const missingAddress = makeKycState({ address: null });
    expect(nextAfter(missingAddress, "selfie")).toBe("address");
    expect(nextAfter(makeKycState(), "document")).toBe("review");
  });
});

describe("what can change", () => {
  it.each([
    ["not_started", true],
    ["rejected", true],
    ["pending", false],
    ["approved", false],
  ] as const)("a %s check can be edited: %p", (status, editable) => {
    expect(canEdit(makeKycState({ status }))).toBe(editable);
  });

  it("is ready to send when every step is saved and it can still change", () => {
    expect(readyToSubmit(makeKycState())).toBe(true);
    expect(readyToSubmit(makeKycState({ selfie: null }))).toBe(false);
    expect(readyToSubmit(makeKycState({ status: "pending" }))).toBe(false);
  });

  it("says a pending check is slow after a day", () => {
    const now = Date.parse("2026-11-29T12:00:00Z");
    const sent = (at: string) => makeKycState({ status: "pending", submittedAt: at });
    expect(isTakingLong(sent("2026-11-28T11:00:00Z"), now)).toBe(true);
    expect(isTakingLong(sent("2026-11-29T09:00:00Z"), now)).toBe(false);
    expect(isTakingLong(makeKycState({ status: "pending" }), now)).toBe(false);
    expect(isTakingLong(makeKycState({ submittedAt: "2026-01-01T00:00:00Z" }), now)).toBe(false);
  });
});

describe("checkPersonal", () => {
  const today = new Date("2026-11-29T12:00:00Z");
  const good = { fullName: "Amina Rahman", dateOfBirth: "1990-04-21", nationality: "BD" };

  it("accepts good details", () => {
    expect(checkPersonal(good, today)).toEqual({});
  });

  it("asks for every missing field", () => {
    expect(Object.keys(checkPersonal({}, today))).toEqual(["fullName", "dateOfBirth", "nationality"]);
    expect(Object.keys(checkPersonal(null, today))).toEqual(["fullName", "dateOfBirth", "nationality"]);
  });

  it("rejects a date that doesn't exist", () => {
    expect(checkPersonal({ ...good, dateOfBirth: "1990-02-30" }, today).dateOfBirth).toMatch(/date of birth/);
  });

  it("turns away under-18s, counting the birthday itself", () => {
    expect(checkPersonal({ ...good, dateOfBirth: "2008-11-30" }, today).dateOfBirth).toBe("You must be 18 or over to invest.");
    expect(checkPersonal({ ...good, dateOfBirth: "2008-11-29" }, today)).toEqual({});
  });

  it("catches an impossible age", () => {
    expect(checkPersonal({ ...good, dateOfBirth: "1890-01-01" }, today).dateOfBirth).toBe("Check the year of your date of birth.");
  });

  it("works out age around the birthday", () => {
    expect(ageOn("2000-06-15", new Date("2026-06-14T00:00:00Z"))).toBe(25);
    expect(ageOn("2000-06-15", new Date("2026-06-15T00:00:00Z"))).toBe(26);
  });
});

describe("checkAddress", () => {
  it("accepts an address without a second line", () => {
    expect(checkAddress({ line1: "12 Lake Road", city: "Dhaka", postcode: "1212", country: "BD" })).toEqual({});
  });

  it("asks for each required field", () => {
    expect(Object.keys(checkAddress({ line2: "Flat 2" }))).toEqual(["line1", "city", "postcode", "country"]);
  });
});

describe("checkPhoto", () => {
  it("accepts a JPEG within the limit", () => {
    expect(checkPhoto({ size: 900_000, type: "image/jpeg" }, "your face")).toBeNull();
  });

  it.each([
    [null, "Add a photo of your face."],
    [{ size: 0, type: "image/jpeg" }, "Add a photo of your face."],
    [{ size: 10, type: "application/pdf" }, "Use a JPEG, PNG or HEIC photo."],
    [{ size: MAX_PHOTO_BYTES + 1, type: "image/png" }, "This photo is too large. Take it again, or choose a smaller one."],
  ])("explains what's wrong with %p", (file, message) => {
    expect(checkPhoto(file, "your face")).toBe(message);
  });
});
