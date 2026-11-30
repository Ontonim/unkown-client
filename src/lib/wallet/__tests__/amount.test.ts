import { centsToInput, checkWithdrawAmount, MAX_AMOUNT_CENTS, parseAmount } from "@/lib/wallet/amount";

describe("parseAmount", () => {
  it.each([
    ["1019.90", 101_990],
    ["1,019.90", 101_990],
    ["$1019.9", 101_990],
    [" 1019 ", 101_900],
    ["1019.", 101_900],
    [".5", 50],
    ["0.01", 1],
  ])("reads %p as %p cents", (text, cents) => {
    expect(parseAmount(text)).toBe(cents);
  });

  it.each(["", "0", "0.00", "-5", "1.234", "abc", "1e3", "12.3.4", "1000000001"])("refuses %p", (text) => {
    expect(parseAmount(text)).toBeNull();
  });

  it("refuses more than the biggest amount", () => {
    expect(parseAmount("100000000.00")).toBe(MAX_AMOUNT_CENTS);
    expect(parseAmount("100000000.01")).toBeNull();
  });
});

describe("centsToInput", () => {
  it("writes cents back as a plain amount with two decimals", () => {
    expect(centsToInput(101_990)).toBe("1019.90");
    expect(centsToInput(5)).toBe("0.05");
  });
});

describe("checkWithdrawAmount", () => {
  const limits = { availableCents: 65_000, minCents: 2_000, format: (c: number) => `$${(c / 100).toFixed(2)}` };

  it("allows an amount between the minimum and Available", () => {
    expect(checkWithdrawAmount(65_000, limits)).toBeNull();
    expect(checkWithdrawAmount(2_000, limits)).toBeNull();
  });

  it("says what is wrong", () => {
    expect(checkWithdrawAmount(null, limits)).toMatch(/Enter an amount/);
    expect(checkWithdrawAmount(1_999, limits)).toBe("The smallest withdrawal is $20.00");
    expect(checkWithdrawAmount(65_001, limits)).toBe("You can withdraw $650.00 now");
  });
});
