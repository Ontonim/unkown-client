import { isCountryCode, isEmail, isFilled, isOtp, isStrongPassword, toE164 } from "@/lib/utils/validation";

describe("isEmail", () => {
  it.each(["a@b.co", "first.last@example.com", "  spaced@example.com  "])("accepts %p", (v) => {
    expect(isEmail(v)).toBe(true);
  });

  it.each(["", "plain", "a@b", "a b@c.com", null, undefined, 42])("rejects %p", (v) => {
    expect(isEmail(v)).toBe(false);
  });
});

describe("isFilled", () => {
  it("accepts a string with text", () => expect(isFilled(" x ")).toBe(true));
  it.each(["", "   ", null, undefined, 0])("rejects %p", (v) => expect(isFilled(v)).toBe(false));
});

describe("isCountryCode", () => {
  it("accepts two upper-case letters", () => expect(isCountryCode("BD")).toBe(true));
  it.each(["bd", "BGD", "B", "", 1])("rejects %p", (v) => expect(isCountryCode(v)).toBe(false));
});

describe("toE164", () => {
  it("strips spaces and dashes from an international number", () => {
    expect(toE164("+880 1712-345678")).toBe("+8801712345678");
  });

  it("trims surrounding whitespace", () => {
    expect(toE164("  +44 20 7946 0958 ")).toBe("+442079460958");
  });

  it("needs a leading +", () => expect(toE164("01712345678")).toBeNull());
  it("rejects fewer than 8 digits", () => expect(toE164("+1234567")).toBeNull());
  it("rejects more than 15 digits", () => expect(toE164("+1234567890123456")).toBeNull());
  it("rejects a non-string", () => expect(toE164(8801712345678)).toBeNull());
});

describe("isStrongPassword", () => {
  it("accepts 8+ characters with a number and an upper-case letter", () => {
    expect(isStrongPassword("Password1")).toBe(true);
  });

  it("accepts a symbol in place of the upper-case letter", () => {
    expect(isStrongPassword("password1!")).toBe(true);
  });

  it.each([
    ["too short", "Pass1!"],
    ["no number", "Password!"],
    ["no upper-case letter or symbol", "password1"],
    ["not a string", 12345678],
  ])("rejects a password that is %s", (_, v) => {
    expect(isStrongPassword(v)).toBe(false);
  });
});

describe("isOtp", () => {
  it("accepts six digits by default", () => expect(isOtp("123456")).toBe(true));
  it("honours a custom length", () => expect(isOtp("1234", 4)).toBe(true));
  it.each(["12345", "1234567", "12a456", "", null])("rejects %p", (v) => expect(isOtp(v)).toBe(false));
});
