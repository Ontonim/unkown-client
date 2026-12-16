import { countries } from "@/lib/utils/countries";
import { dialCode, phoneRules, searchDialCodes, toCountryMobile, toCountryPhone, toMobileE164 } from "@/lib/utils/phone";
import { hasFlag } from "@/components/ui/CountryFlag";

describe("phoneRules", () => {
  it("has a calling code and a flag for every offered country", () => {
    for (const c of countries) {
      expect(phoneRules[c.code]).toBeDefined();
      expect(hasFlag(c.code)).toBe(true);
    }
  });
});

describe("toCountryMobile", () => {
  it.each([
    ["BD", "01712 345678", "+8801712345678"],
    ["BD", "1712345678", "+8801712345678"],
    ["BD", "8801712345678", "+8801712345678"],
    ["GB", "07911 123456", "+447911123456"],
    ["GB", "7911-123-456", "+447911123456"],
    ["IN", "98765 43210", "+919876543210"],
    ["US", "(415) 555-2671", "+14155552671"],
    ["AE", "050 123 4567", "+971501234567"],
    ["GB", "+880 1712 345678", "+8801712345678"],
  ])("%s %s → %s", (country, raw, e164) => {
    expect(toCountryMobile(country, raw)).toBe(e164);
  });

  it.each([
    ["BD", "0171234"],
    ["BD", "07911123456"],
    ["GB", "020 7946 0958"],
    ["GB", "abc"],
    ["XX", "07911123456"],
    ["BD", ""],
  ])("refuses %s %p", (country, raw) => {
    expect(toCountryMobile(country, raw)).toBeNull();
  });
});

describe("toCountryPhone", () => {
  it("takes any line, mobile or office, by its length", () => {
    expect(toCountryPhone("GB", "020 7946 0958")).toBe("+442079460958");
    expect(toCountryPhone("KE", "0712 345678")).toBe("+254712345678");
    expect(toCountryPhone("BD", "+254 712 345678")).toBe("+254712345678");
    expect(toCountryPhone("BD", "0044 20 7946 0958")).toBe("+442079460958");
  });

  it("refuses numbers too short or too long, and unknown codes", () => {
    expect(toCountryPhone("KE", "12")).toBeNull();
    expect(toCountryPhone("KE", "1234567890123456")).toBeNull();
    expect(toCountryPhone("XX", "0712 345678")).toBeNull();
    expect(toCountryPhone("GB", "")).toBeNull();
  });
});

describe("toMobileE164", () => {
  it("takes full international mobile numbers and Bangladesh's local forms", () => {
    expect(toMobileE164("+44 7911 123456")).toBe("+447911123456");
    expect(toMobileE164("0044 7911 123456")).toBe("+447911123456");
    expect(toMobileE164("01712-345678")).toBe("+8801712345678");
  });

  it("refuses landlines, unknown codes and anything that isn't a number", () => {
    expect(toMobileE164("+44 20 7946 0958")).toBeNull();
    expect(toMobileE164("+999 123456789")).toBeNull();
    expect(toMobileE164(42)).toBeNull();
  });
});

describe("searchDialCodes", () => {
  it("finds by calling code, with or without +, and by name", () => {
    expect(searchDialCodes("+880").map((c) => c.code)).toEqual(["BD"]);
    expect(searchDialCodes("44").map((c) => c.code)).toEqual(["GB"]);
    expect(searchDialCodes("1").map((c) => c.code)).toEqual(expect.arrayContaining(["US", "CA"]));
    expect(searchDialCodes("uk")[0].code).toBe("GB");
  });

  it("writes the code with its +", () => {
    expect(dialCode("BD")).toBe("+880");
    expect(dialCode("XX")).toBe("");
  });
});
