/**
 * Countries offered in the registration and company forms, as ISO 3166-1
 * alpha-2 codes (what the API expects). Names are written out rather than
 * generated, so the server and the browser render identical options.
 * Add a country here to offer it.
 */
export const countries: { code: string; name: string }[] = [
  { code: "BD", name: "Bangladesh" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "AU", name: "Australia" },
  { code: "BH", name: "Bahrain" },
  { code: "CA", name: "Canada" },
  { code: "CN", name: "China" },
  { code: "DE", name: "Germany" },
  { code: "EG", name: "Egypt" },
  { code: "ES", name: "Spain" },
  { code: "ET", name: "Ethiopia" },
  { code: "FR", name: "France" },
  { code: "GB", name: "United Kingdom" },
  { code: "GH", name: "Ghana" },
  { code: "HK", name: "Hong Kong" },
  { code: "ID", name: "Indonesia" },
  { code: "IE", name: "Ireland" },
  { code: "IN", name: "India" },
  { code: "IT", name: "Italy" },
  { code: "JP", name: "Japan" },
  { code: "KE", name: "Kenya" },
  { code: "KR", name: "South Korea" },
  { code: "KW", name: "Kuwait" },
  { code: "LK", name: "Sri Lanka" },
  { code: "MA", name: "Morocco" },
  { code: "MV", name: "Maldives" },
  { code: "MY", name: "Malaysia" },
  { code: "NG", name: "Nigeria" },
  { code: "NL", name: "Netherlands" },
  { code: "NP", name: "Nepal" },
  { code: "NZ", name: "New Zealand" },
  { code: "OM", name: "Oman" },
  { code: "PH", name: "Philippines" },
  { code: "PK", name: "Pakistan" },
  { code: "QA", name: "Qatar" },
  { code: "RW", name: "Rwanda" },
  { code: "SA", name: "Saudi Arabia" },
  { code: "SE", name: "Sweden" },
  { code: "SG", name: "Singapore" },
  { code: "TH", name: "Thailand" },
  { code: "TR", name: "Türkiye" },
  { code: "TZ", name: "Tanzania" },
  { code: "UG", name: "Uganda" },
  { code: "US", name: "United States" },
  { code: "VN", name: "Vietnam" },
  { code: "ZA", name: "South Africa" },
];

/** Other names people type for a country, so a search for "UK" or "Turkey" still finds it. */
const otherNames: Record<string, string[]> = {
  AE: ["UAE", "Emirates", "Dubai", "Abu Dhabi"],
  CN: ["PRC"],
  DE: ["Deutschland"],
  GB: ["UK", "Britain", "Great Britain", "England", "Scotland", "Wales", "Northern Ireland"],
  KR: ["Korea"],
  NL: ["Holland"],
  SA: ["KSA"],
  TR: ["Turkey"],
  US: ["USA", "America"],
};

/** Lower case without accents: "Türkiye" is found by "turkiye". */
const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

/** A country by its code, or undefined. */
export const findCountry = (code: string) => countries.find((c) => c.code === code);

/**
 * The countries matching what was typed, best match first: the exact code
 * ("in" → India), then names starting with it, then a word or another name
 * starting with it, then names containing it. Ties keep the list's order.
 */
export function searchCountries(query: string, list = countries) {
  const q = fold(query);
  if (!q) return list;
  const rank = (c: { code: string; name: string }) => {
    const name = fold(c.name);
    if (c.code.toLowerCase() === q) return 0;
    if (name.startsWith(q)) return 1;
    if (name.split(/[\s-]+/).some((w) => w.startsWith(q))) return 2;
    if ((otherNames[c.code] ?? []).some((n) => fold(n).startsWith(q))) return 2;
    if (name.includes(q)) return 3;
    return -1;
  };
  return list
    .map((c, i) => ({ c, i, r: rank(c) }))
    .filter((x) => x.r >= 0)
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .map((x) => x.c);
}
