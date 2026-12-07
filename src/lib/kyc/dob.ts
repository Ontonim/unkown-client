import { MIN_AGE, ageOn } from "./steps";

/**
 * The date of birth field: three boxes (day, month, year) that type in one
 * go, and a calendar that asks for the year first, then the month, then the
 * day, so nobody pages back through decades of months. Pure functions; the
 * state is in useDateOfBirth.
 */

export type DateParts = { day: string; month: string; year: string };
export type DatePart = keyof DateParts;

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** The oldest anyone can be, for the calendar's list of years. */
export const MAX_AGE = 100;

const two = (n: number | string) => String(n).padStart(2, "0");

/**
 * What a box holds after typing, and whether to move on to the next box. A
 * day starting 4 to 9 can only be one digit, so "5" becomes "05" at once;
 * the same for a month starting 2 to 9.
 */
export function typeInto(part: DatePart, raw: string): { value: string; done: boolean } {
  const digits = raw.replace(/\D/g, "");
  if (part === "year") {
    const value = digits.slice(0, 4);
    return { value, done: value.length === 4 };
  }
  const value = digits.slice(0, 2);
  const highestFirst = part === "day" ? 3 : 1;
  if (value.length === 1 && Number(value) > highestFirst) return { value: two(value), done: true };
  return { value, done: value.length === 2 };
}

/** "4" → "04" when leaving a box early (a "/" typed after it). */
export const padPart = (part: DatePart, value: string) => (part !== "year" && value.length === 1 ? two(value) : value);

/** A whole date pasted in one go: "21/04/1990", "21-4-1990", "21 04 1990", "21.04.1990", "21041990" or "1990-04-21". */
export function parseDateText(text: string): DateParts | null {
  const t = text.trim();
  let m = t.match(/^(\d{4})[-/. ](\d{1,2})[-/. ](\d{1,2})$/);
  if (m) return { day: two(m[3]), month: two(m[2]), year: m[1] };
  m = t.match(/^(\d{1,2})\s*[-/. ]\s*(\d{1,2})\s*[-/. ]\s*(\d{4})$/);
  if (m) return { day: two(m[1]), month: two(m[2]), year: m[3] };
  m = t.match(/^(\d{2})(\d{2})(\d{4})$/);
  if (m) return { day: m[1], month: m[2], year: m[3] };
  return null;
}

export const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** The latest date of birth allowed: MIN_AGE years before today. */
export function latestBirthday(today: Date) {
  const year = today.getUTCFullYear() - MIN_AGE;
  const month = today.getUTCMonth() + 1;
  // 29 February, MIN_AGE years ago, may not exist.
  return { year, month, day: Math.min(today.getUTCDate(), daysIn(year, month)) };
}

/** The years offered in the calendar, newest first. */
export function birthYears(today: Date): number[] {
  const newest = latestBirthday(today).year;
  return Array.from({ length: MAX_AGE - MIN_AGE + 1 }, (_, i) => newest - i);
}

/** True when this month, or this day, is too recent for someone old enough to invest. */
export function isTooRecent(today: Date, year: number, month: number, day?: number) {
  const latest = latestBirthday(today);
  if (year !== latest.year) return year > latest.year;
  if (month !== latest.month) return month > latest.month;
  return day !== undefined && day > latest.day;
}

/** A month as weeks of day numbers, Monday first; null pads the first and last week. */
export function monthGrid(year: number, month: number): (number | null)[][] {
  const lead = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysIn(year, month) }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

/** The date as "YYYY-MM-DD" when the boxes hold a real date, else null. */
export function toIsoDate({ day, month, year }: DateParts): string | null {
  if (!/^\d{4}$/.test(year) || !/^\d{1,2}$/.test(month) || !/^\d{1,2}$/.test(day)) return null;
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (m < 1 || m > 12 || d < 1 || d > daysIn(y, m)) return null;
  return `${year}-${two(m)}-${two(d)}`;
}

export type DateReading =
  | { kind: "empty" | "partial" }
  | { kind: "invalid" | "too_young" | "too_old"; message: string }
  | { kind: "ok"; text: string; age: number };

/**
 * What the boxes say, read back in words under the field: "21 April 1990,
 * 36 years old" once the date is whole, or what is wrong with it. Quiet
 * while the date is still being typed.
 */
export function readDate(parts: DateParts, today: Date): DateReading {
  const { day, month, year } = parts;
  if (!day && !month && !year) return { kind: "empty" };
  if (!day || !month || year.length < 4) return { kind: "partial" };
  const m = Number(month);
  if (m < 1 || m > 12) return { kind: "invalid", message: "The month is a number from 1 to 12." };
  const iso = toIsoDate(parts);
  if (!iso) {
    const most = daysIn(Number(year), m);
    return { kind: "invalid", message: `${MONTHS[m - 1]} ${year} has ${most} days. Check the day.` };
  }
  const age = ageOn(iso, today);
  if (age < MIN_AGE) return { kind: "too_young", message: `You must be ${MIN_AGE} or over to invest.` };
  if (age > 120) return { kind: "too_old", message: "Check the year." };
  return { kind: "ok", text: `${Number(day)} ${MONTHS[m - 1]} ${year}`, age };
}
