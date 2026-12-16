import { countries, searchCountries } from "@/lib/utils/countries";
import { toBdMobile } from "@/lib/utils/validation";

/**
 * Each offered country's calling code and what one of its mobile numbers
 * looks like after the code (the national number, without its trunk "0").
 * The patterns are for mobiles, so a landline is refused where the two can
 * be told apart (in the UK a mobile starts with 7, in Bangladesh with 13–19).
 * Add a country here when adding it to src/lib/utils/countries.ts.
 */
export const phoneRules: Record<string, { dial: string; mobile: RegExp }> = {
  BD: { dial: "880", mobile: /^1[3-9]\d{8}$/ },
  AE: { dial: "971", mobile: /^5\d{8}$/ },
  AU: { dial: "61", mobile: /^4\d{8}$/ },
  BH: { dial: "973", mobile: /^[36]\d{7}$/ },
  CA: { dial: "1", mobile: /^[2-9]\d{9}$/ },
  CN: { dial: "86", mobile: /^1[3-9]\d{9}$/ },
  DE: { dial: "49", mobile: /^1[5-7]\d{8,9}$/ },
  EG: { dial: "20", mobile: /^1[0125]\d{8}$/ },
  ES: { dial: "34", mobile: /^[67]\d{8}$/ },
  ET: { dial: "251", mobile: /^[79]\d{8}$/ },
  FR: { dial: "33", mobile: /^[67]\d{8}$/ },
  GB: { dial: "44", mobile: /^7\d{9}$/ },
  GH: { dial: "233", mobile: /^[25]\d{8}$/ },
  HK: { dial: "852", mobile: /^[4-9]\d{7}$/ },
  ID: { dial: "62", mobile: /^8\d{8,11}$/ },
  IE: { dial: "353", mobile: /^8[3-9]\d{7}$/ },
  IN: { dial: "91", mobile: /^[6-9]\d{9}$/ },
  IT: { dial: "39", mobile: /^3\d{8,9}$/ },
  JP: { dial: "81", mobile: /^[789]0\d{8}$/ },
  KE: { dial: "254", mobile: /^[17]\d{8}$/ },
  KR: { dial: "82", mobile: /^1[016-9]\d{7,8}$/ },
  KW: { dial: "965", mobile: /^[569]\d{7}$/ },
  LK: { dial: "94", mobile: /^7\d{8}$/ },
  MA: { dial: "212", mobile: /^[67]\d{8}$/ },
  MV: { dial: "960", mobile: /^[79]\d{6}$/ },
  MY: { dial: "60", mobile: /^1\d{8,9}$/ },
  NG: { dial: "234", mobile: /^[789][01]\d{8}$/ },
  NL: { dial: "31", mobile: /^6\d{8}$/ },
  NP: { dial: "977", mobile: /^9[78]\d{8}$/ },
  NZ: { dial: "64", mobile: /^2\d{7,9}$/ },
  OM: { dial: "968", mobile: /^[79]\d{7}$/ },
  PH: { dial: "63", mobile: /^9\d{9}$/ },
  PK: { dial: "92", mobile: /^3\d{9}$/ },
  QA: { dial: "974", mobile: /^[3567]\d{7}$/ },
  RW: { dial: "250", mobile: /^7[2389]\d{7}$/ },
  SA: { dial: "966", mobile: /^5\d{8}$/ },
  SE: { dial: "46", mobile: /^7\d{8}$/ },
  SG: { dial: "65", mobile: /^[89]\d{7}$/ },
  TH: { dial: "66", mobile: /^[689]\d{8}$/ },
  TR: { dial: "90", mobile: /^5\d{9}$/ },
  TZ: { dial: "255", mobile: /^[67]\d{8}$/ },
  UG: { dial: "256", mobile: /^7\d{8}$/ },
  US: { dial: "1", mobile: /^[2-9]\d{9}$/ },
  VN: { dial: "84", mobile: /^[35789]\d{8}$/ },
  ZA: { dial: "27", mobile: /^[678]\d{8}$/ },
};

/** "+880" for "BD"; empty for a country without a rule. */
export const dialCode = (country: string) => (phoneRules[country] ? `+${phoneRules[country].dial}` : "");

const clean = (v: string) => v.trim().replace(/[\s().-]/g, "").replace(/^00/, "+");

/**
 * A full international number ("+44 7911 123456", "0044…") → "+447911123456",
 * if it is a mobile number of one of the offered countries; null otherwise.
 * Bangladesh's local forms ("01712-345678") are still taken, as before.
 */
export function toMobileE164(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const bd = toBdMobile(v);
  if (bd) return bd;
  const digits = clean(v);
  if (!/^\+\d{6,15}$/.test(digits)) return null;
  const n = digits.slice(1);
  const ok = Object.values(phoneRules).some((r) => n.startsWith(r.dial) && r.mobile.test(n.slice(r.dial.length)));
  return ok ? `+${n}` : null;
}

/**
 * What was typed next to a chosen country's code → its E.164 form, or null.
 * The number may be typed with or without its trunk "0" ("07911 123456" or
 * "7911 123456"), with the country's code in front, or in full with "+".
 */
export function toCountryMobile(country: string, raw: string): string | null {
  const rule = phoneRules[country];
  if (!rule) return null;
  const digits = clean(raw);
  if (!digits) return null;
  if (digits.startsWith("+")) return toMobileE164(digits);
  if (!/^\d+$/.test(digits)) return null;
  const candidates = [digits, digits.replace(/^0/, "")];
  if (digits.startsWith(rule.dial)) candidates.push(digits.slice(rule.dial.length));
  const national = candidates.find((d) => rule.mobile.test(d));
  return national ? `+${rule.dial}${national}` : null;
}

/**
 * Like toCountryMobile, for any phone number (an office line too): what was
 * typed next to the chosen code → E.164, or null. Only the length is checked
 * (6–14 digits after the code, 8–15 in all), as the API does.
 */
export function toCountryPhone(country: string, raw: string): string | null {
  const rule = phoneRules[country];
  if (!rule) return null;
  const digits = clean(raw);
  if (!digits) return null;
  if (digits.startsWith("+")) return /^\+\d{8,15}$/.test(digits) ? digits : null;
  if (!/^\d+$/.test(digits)) return null;
  // "00…" was turned into "+…" above, so a leading 0 here is the trunk prefix.
  const national = digits.replace(/^0/, "");
  const full = `${rule.dial}${national}`;
  return /^\d{6,14}$/.test(national) && full.length >= 8 && full.length <= 15 ? `+${full}` : null;
}

/** The countries a phone-code search finds: by calling code ("44", "+880") or by name. */
export function searchDialCodes(query: string) {
  const q = query.trim().replace(/^\+/, "");
  if (/^\d+$/.test(q)) return countries.filter((c) => phoneRules[c.code]?.dial.startsWith(q));
  return searchCountries(query);
}
