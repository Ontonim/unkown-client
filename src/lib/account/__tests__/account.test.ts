/** @jest-environment jsdom */
import {
  forgetKycProduct,
  identityPathFor,
  isActiveNow,
  isReturnSlug,
  KYC_RETURN_KEY,
  readKycProduct,
  sortDevices,
  statementLabel,
} from "@/lib/account/account";

const device = (id: string, lastActiveAt: string, current = false) => ({ id, name: id, location: null, lastActiveAt, current });

describe("statementLabel", () => {
  it("names months and years", () => {
    expect(statementLabel({ period: "2026-11", kind: "monthly" })).toBe("November 2026");
    expect(statementLabel({ period: "2026", kind: "yearly" })).toBe("2026, whole year");
  });

  it("shows a period it can't read as sent", () => {
    expect(statementLabel({ period: "Q4 2026", kind: "monthly" })).toBe("Q4 2026");
    expect(statementLabel({ period: "FY26", kind: "yearly" })).toBe("FY26");
  });
});

describe("devices", () => {
  const now = Date.parse("2026-12-01T15:00:00Z");

  it("counts the last 5 minutes, and this device, as active now", () => {
    expect(isActiveNow(device("a", "2026-12-01T14:57:00Z"), now)).toBe(true);
    expect(isActiveNow(device("b", "2026-12-01T14:50:00Z"), now)).toBe(false);
    expect(isActiveNow(device("c", "2026-11-01T00:00:00Z", true), now)).toBe(true);
  });

  it("puts this device first, then the most recently used", () => {
    const sorted = sortDevices([device("old", "2026-11-01T00:00:00Z"), device("new", "2026-12-01T10:00:00Z"), device("me", "2026-10-01T00:00:00Z", true)]);
    expect(sorted.map((d) => d.id)).toEqual(["me", "new", "old"]);
  });
});

describe("the way back after the identity check", () => {
  beforeEach(() => localStorage.clear());

  it("links to the identity check with the product", () => {
    expect(identityPathFor("tea-co")).toBe("/app/account/identity?product=tea-co");
    expect(isReturnSlug("tea-co")).toBe(true);
    expect(isReturnSlug("../admin")).toBe(false);
  });

  it("reads a safe remembered product, and forgets it", () => {
    expect(readKycProduct()).toBeNull();
    localStorage.setItem(KYC_RETURN_KEY, "tea-co");
    expect(readKycProduct()).toBe("tea-co");
    forgetKycProduct();
    expect(readKycProduct()).toBeNull();
    localStorage.setItem(KYC_RETURN_KEY, "<script>");
    expect(readKycProduct()).toBeNull();
  });

  it("copes with storage that throws", () => {
    const get = jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const remove = jest.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(readKycProduct()).toBeNull();
    expect(() => forgetKycProduct()).not.toThrow();
    get.mockRestore();
    remove.mockRestore();
  });
});
