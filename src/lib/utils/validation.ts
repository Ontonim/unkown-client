/**
 * Server-side checks for action inputs. Server actions are public HTTP
 * endpoints, so they re-check what the forms already check.
 */

export const isEmail = (v: unknown): v is string => typeof v === "string" && /^\S+@\S+\.\S+$/.test(v.trim());

/** A full web address: "https://example.com". */
export const isWebsite = (v: unknown): v is string => typeof v === "string" && /^https?:\/\/[^\s/]+\.[^\s/.]{2,}(\/\S*)?$/.test(v.trim());

export const isFilled = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

export const isCountryCode = (v: unknown): v is string => typeof v === "string" && /^[A-Z]{2}$/.test(v);

/** "+880 1712-345678" → "+8801712345678"; null when it isn't a plausible international number. */
export function toE164(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const trimmed = v.trim();
  const digits = trimmed.replace(/[^\d]/g, "");
  if (!trimmed.startsWith("+") || digits.length < 8 || digits.length > 15) return null;
  return `+${digits}`;
}

/** The registration form's three rules: 8+ characters, a number, an upper-case letter or a symbol. */
export const isStrongPassword = (v: unknown): v is string =>
  typeof v === "string" && v.length >= 8 && /\d/.test(v) && (/[A-Z]/.test(v) || /[^A-Za-z0-9]/.test(v));

/** The API's username rule: 3–30 letters, numbers, "_" or ".". */
export const isUsername = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_.]{3,30}$/.test(v.trim());

/**
 * A Bangladesh mobile number in any form the API accepts ("01712-345678",
 * "8801712345678", "+880 1712 345678") → "+8801712345678"; null otherwise.
 */
export function toBdMobile(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const digits = v.trim().replace(/[\s()-]/g, "");
  const match = /^(?:\+?880|0)(1[3-9]\d{8})$/.exec(digits);
  return match ? `+880${match[1]}` : null;
}

/** The API's password rules, shown as a checklist on the registration form. */
export function passwordRules(p: string) {
  return [
    { label: "8+ characters", ok: p.length >= 8 },
    { label: "A letter", ok: /[A-Za-z]/.test(p) },
    { label: "A number", ok: /\d/.test(p) },
  ];
}

export const meetsPasswordRules = (v: unknown): v is string =>
  typeof v === "string" && passwordRules(v).every((rule) => rule.ok);

export const isOtp =(v: unknown, length = 6): v is string => typeof v === "string" && new RegExp(`^\\d{${length}}$`).test(v);
