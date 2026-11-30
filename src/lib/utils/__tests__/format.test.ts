import { formatCompactMoney, formatMoney, formatNumber } from "@/lib/utils/format";

describe("formatMoney", () => {
  it("formats whole dollars with separators", () => {
    expect(formatMoney(1_234_567)).toBe("$1,234,567");
  });

  it("rounds to the nearest dollar", () => {
    expect(formatMoney(99.5)).toBe("$100");
    expect(formatMoney(99.4)).toBe("$99");
  });
});

describe("formatCompactMoney", () => {
  it("shortens large amounts", () => {
    expect(formatCompactMoney(48_600_000)).toBe("$48.6M");
    expect(formatCompactMoney(2_500)).toBe("$2.5K");
  });
});

describe("formatNumber", () => {
  it("adds separators and drops decimals", () => {
    expect(formatNumber(12_345.6)).toBe("12,346");
  });
});
