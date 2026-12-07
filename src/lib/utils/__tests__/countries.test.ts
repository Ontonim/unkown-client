import { countries, findCountry, searchCountries } from "@/lib/utils/countries";
import { hasFlag } from "@/components/ui/CountryFlag";

const names = (q: string) => searchCountries(q).map((c) => c.name);

describe("countries", () => {
  it("uses ISO 3166-1 alpha-2 codes", () => {
    for (const c of countries) expect(c.code).toMatch(/^[A-Z]{2}$/);
  });

  it("has no duplicate codes", () => {
    const codes = countries.map((c) => c.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("gives every country a name", () => {
    for (const c of countries) expect(c.name.trim()).not.toBe("");
  });

  it("has a flag for every country offered", () => {
    expect(countries.filter((c) => !hasFlag(c.code)).map((c) => c.code)).toEqual([]);
  });

  it("finds a country by its code", () => {
    expect(findCountry("BD")?.name).toBe("Bangladesh");
    expect(findCountry("XX")).toBeUndefined();
  });
});

describe("searchCountries", () => {
  it("lists every country, in order, for an empty search", () => {
    expect(searchCountries("  ")).toBe(countries);
  });

  it("puts names starting with the search first, ignoring case", () => {
    expect(names("ban")[0]).toBe("Bangladesh");
    expect(names("NE").slice(0, 3)).toEqual(["Netherlands", "Nepal", "New Zealand"]);
  });

  it("puts an exact code first", () => {
    expect(names("in")[0]).toBe("India");
    expect(names("us")[0]).toBe("United States");
  });

  it("matches a later word in the name", () => {
    expect(names("arab")).toEqual(["United Arab Emirates", "Saudi Arabia"]);
    expect(names("kingdom")).toEqual(["United Kingdom"]);
  });

  it("knows the names people often type instead", () => {
    expect(names("uk")[0]).toBe("United Kingdom");
    expect(names("england")).toEqual(["United Kingdom"]);
    expect(names("turkey")).toEqual(["Türkiye"]);
    expect(names("dubai")).toEqual(["United Arab Emirates"]);
  });

  it("ignores accents", () => {
    expect(names("turkiye")).toEqual(["Türkiye"]);
  });

  it("finds nothing for a name not offered", () => {
    expect(searchCountries("atlantis")).toEqual([]);
  });
});
