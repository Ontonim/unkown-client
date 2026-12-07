import { birthYears, isTooRecent, latestBirthday, monthGrid, padPart, parseDateText, readDate, toIsoDate, typeInto } from "@/lib/kyc/dob";

const today = new Date(Date.UTC(2026, 11, 7));

describe("typeInto", () => {
  it("waits for a second digit when the first could start a longer day or month", () => {
    expect(typeInto("day", "2")).toEqual({ value: "2", done: false });
    expect(typeInto("day", "3")).toEqual({ value: "3", done: false });
    expect(typeInto("month", "1")).toEqual({ value: "1", done: false });
    expect(typeInto("day", "0")).toEqual({ value: "0", done: false });
  });

  it("finishes a day of 4 to 9, or a month of 2 to 9, at once", () => {
    expect(typeInto("day", "5")).toEqual({ value: "05", done: true });
    expect(typeInto("month", "4")).toEqual({ value: "04", done: true });
  });

  it("moves on once a box is full", () => {
    expect(typeInto("day", "21")).toEqual({ value: "21", done: true });
    expect(typeInto("year", "199")).toEqual({ value: "199", done: false });
    expect(typeInto("year", "1990")).toEqual({ value: "1990", done: true });
  });

  it("keeps digits only", () => {
    expect(typeInto("month", "a1b2")).toEqual({ value: "12", done: true });
  });
});

it("pads a one-digit day or month when leaving it early", () => {
  expect(padPart("day", "4")).toBe("04");
  expect(padPart("month", "12")).toBe("12");
  expect(padPart("year", "19")).toBe("19");
});

describe("parseDateText", () => {
  it.each(["21/04/1990", "21-4-1990", "21 04 1990", "21.04.1990", "21 / 4 / 1990", "21041990", "1990-04-21"])("reads %s", (text) => {
    expect(parseDateText(text)).toEqual({ day: "21", month: "04", year: "1990" });
  });

  it("ignores anything else", () => {
    expect(parseDateText("21 April 1990")).toBeNull();
    expect(parseDateText("1990")).toBeNull();
  });
});

it("checks the date is real", () => {
  expect(toIsoDate({ day: "29", month: "02", year: "2000" })).toBe("2000-02-29");
  expect(toIsoDate({ day: "29", month: "02", year: "1999" })).toBeNull();
  expect(toIsoDate({ day: "1", month: "13", year: "1999" })).toBeNull();
  expect(toIsoDate({ day: "1", month: "1", year: "99" })).toBeNull();
});

describe("readDate", () => {
  it("stays quiet while the date is being typed", () => {
    expect(readDate({ day: "", month: "", year: "" }, today).kind).toBe("empty");
    expect(readDate({ day: "21", month: "04", year: "19" }, today).kind).toBe("partial");
  });

  it("reads a whole date back in words, with the age", () => {
    expect(readDate({ day: "21", month: "04", year: "1990" }, today)).toEqual({ kind: "ok", text: "21 April 1990", age: 36 });
  });

  it("says what is wrong", () => {
    expect(readDate({ day: "31", month: "02", year: "1990" }, today)).toEqual({ kind: "invalid", message: "February 1990 has 28 days. Check the day." });
    expect(readDate({ day: "01", month: "13", year: "1990" }, today).kind).toBe("invalid");
    expect(readDate({ day: "08", month: "12", year: "2008" }, today).kind).toBe("too_young");
    expect(readDate({ day: "07", month: "12", year: "2008" }, today).kind).toBe("ok");
    expect(readDate({ day: "01", month: "01", year: "1890" }, today).kind).toBe("too_old");
  });
});

describe("the calendar", () => {
  it("offers years from the newest allowed back 100 years", () => {
    const years = birthYears(today);
    expect(years[0]).toBe(2008);
    expect(years.at(-1)).toBe(1926);
  });

  it("keeps a 29 February birthday when the year has none", () => {
    expect(latestBirthday(new Date(Date.UTC(2024, 1, 29)))).toEqual({ year: 2006, month: 2, day: 28 });
  });

  it("marks months and days too recent for an investor", () => {
    expect(isTooRecent(today, 2008, 12)).toBe(false);
    expect(isTooRecent(today, 2008, 12, 7)).toBe(false);
    expect(isTooRecent(today, 2008, 12, 8)).toBe(true);
    expect(isTooRecent(today, 2009, 1)).toBe(true);
    expect(isTooRecent(today, 1990, 12, 31)).toBe(false);
  });

  it("lays a month out in weeks starting on Monday", () => {
    // 1 April 1990 was a Sunday.
    const weeks = monthGrid(1990, 4);
    expect(weeks[0]).toEqual([null, null, null, null, null, null, 1]);
    expect(weeks.flat().filter(Boolean)).toHaveLength(30);
    for (const w of weeks) expect(w).toHaveLength(7);
  });
});
