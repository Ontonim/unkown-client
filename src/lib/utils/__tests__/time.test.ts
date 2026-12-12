import { CHART_SHIFT_S, zoneDate, zoneDayKey, zoneHour, zoneStartOfDay, zoneYear } from "@/lib/utils/time";

describe("Bangladesh time", () => {
  // 21:42 UTC on 8 Dec is 3:42 am on 9 Dec in Bangladesh.
  const late = Date.parse("2026-12-08T21:42:00Z");

  it("reads the day, date, hour and year in Bangladesh", () => {
    expect(zoneDayKey(late)).toBe("2026-12-09");
    expect(zoneDayKey(new Date("2026-12-08T17:59:00Z"))).toBe("2026-12-08");
    expect(zoneDate(late)).toBe(9);
    expect(zoneHour(late)).toBe(3);
    expect(zoneYear(Date.parse("2026-12-31T19:00:00Z"))).toBe(2027);
  });

  it("starts a day at midnight in Bangladesh, 18:00 UTC the day before", () => {
    expect(new Date(zoneStartOfDay(late)).toISOString()).toBe("2026-12-08T18:00:00.000Z");
  });

  it("moves chart times by six hours", () => {
    expect(CHART_SHIFT_S).toBe(6 * 60 * 60);
  });
});
