import { currency } from "@/data/site";
import { APP_TIME_ZONE, zoneYear } from "@/lib/utils/time";

const money = new Intl.NumberFormat(currency.locale, {
  style: "currency",
  currency: currency.code,
  maximumFractionDigits: 0,
});

const compactMoney = new Intl.NumberFormat(currency.locale, {
  style: "currency",
  currency: currency.code,
  notation: "compact",
  maximumFractionDigits: 2,
});

const number = new Intl.NumberFormat(currency.locale, { maximumFractionDigits: 0 });

export const formatMoney = (value: number) => money.format(Math.round(value));
export const formatCompactMoney = (value: number) => compactMoney.format(value);
export const formatNumber = (value: number) => number.format(value);

/**
 * Money from the API: integer minor units (cents) in the currency the
 * response names (USD on this platform). Always two decimals in the app, so
 * $1,019.90 never reads as $1,019.9 and amounts line up in columns.
 */
export function formatCents(cents: number, currencyCode: string, locale = currency.locale) {
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency: currencyCode, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(cents / 100);
  } catch {
    // An unknown currency code: show the amount with the code rather than fail.
    return `${(cents / 100).toFixed(2)} ${currencyCode}`;
  }
}

/** "14 Dec" for a date this year, "14 Dec 2027" otherwise. Shown in Bangladesh time. */
export function formatShortDate(iso: string, now = new Date(), locale = currency.locale) {
  const date = new Date(iso);
  const sameYear = zoneYear(date) === zoneYear(now);
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }), timeZone: APP_TIME_ZONE }).format(date);
}

/** "April 21, 1990" for a plain "YYYY-MM-DD" date such as a date of birth. No time zone shift. */
export function formatPlainDate(date: string, locale = currency.locale) {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

/** "$1,234.56" → ["$1,234", ".56"]; an amount without cents stays whole. */
export function splitFraction(text: string): [string, string] {
  const at = text.lastIndexOf(".");
  return at < 0 ? [text, ""] : [text.slice(0, at), text.slice(at)];
}
