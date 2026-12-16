import { splitFraction } from "@/lib/utils/format";
import { formatCents, formatPlainDate, formatShortDate } from "@/lib/utils/format";

describe("formatCents", () => {
  it("shows cents as dollars with two decimals", () => {
    expect(formatCents(101_990, "USD")).toBe("$1,019.90");
    expect(formatCents(5_000, "USD")).toBe("$50.00");
  });

  it("uses whatever currency the API names", () => {
    expect(formatCents(101_990, "EUR")).toBe("€1,019.90");
  });

  it("keeps the sign of a loss", () => {
    expect(formatCents(-1_500, "USD")).toBe("-$15.00");
  });

  it("falls back to the code for a currency Intl doesn't know", () => {
    expect(formatCents(1_234, "NOT-A-CODE")).toBe("12.34 NOT-A-CODE");
  });
});

describe("formatShortDate", () => {
  const now = new Date("2026-11-29T12:00:00Z");

  it("leaves out the year for this year", () => {
    expect(formatShortDate("2026-12-14T12:00:00Z", now)).toBe("Dec 14");
  });

  it("adds the year for another year", () => {
    expect(formatShortDate("2027-01-03T12:00:00Z", now)).toBe("Jan 3, 2027");
  });
});

describe("formatPlainDate", () => {
  it("writes a date of birth out in full, without a time zone shift", () => {
    expect(formatPlainDate("1990-04-21")).toBe("April 21, 1990");
    expect(formatPlainDate("2000-01-01")).toBe("January 1, 2000");
  });
});

describe("splitFraction", () => {
  it("splits the cents off an amount so they can show quieter", () => {
    expect(splitFraction("$1,234.56")).toEqual(["$1,234", ".56"]);
    expect(splitFraction("$0.00")).toEqual(["$0", ".00"]);
    expect(splitFraction("$12")).toEqual(["$12", ""]);
  });
});
