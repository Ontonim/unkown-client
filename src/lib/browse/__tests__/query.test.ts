import { activeFilterCount, countryFromSearch, isSlug, parseProductQuery, toSearch } from "@/lib/browse/query";

describe("parseProductQuery", () => {
  it("keeps the values the API accepts", () => {
    expect(
      parseProductQuery({ q: "  tea ", category: "food_and_drink", country: "bd", plan: "low_risk", sort: "newest" }),
    ).toEqual({ q: "tea", category: "food_and_drink", country: "BD", plan: "low_risk", sort: "newest" });
  });

  it("drops unknown or unsafe values", () => {
    expect(parseProductQuery({ q: " ", category: "Food & drink", country: "Bangladesh", plan: "medium", sort: "random" })).toEqual({});
  });

  it("takes the first of repeated params and caps the search length", () => {
    const q = parseProductQuery({ plan: ["high_risk", "low_risk"], q: "x".repeat(150) });
    expect(q.plan).toBe("high_risk");
    expect(q.q).toHaveLength(100);
  });
});

describe("toSearch", () => {
  it("builds the page URL without the default sort or the cursor", () => {
    expect(toSearch({ q: "tea", plan: "low_risk", sort: "ending_soon", cursor: "c1" })).toBe("?q=tea&plan=low_risk");
  });

  it("adds the cursor for the API", () => {
    expect(toSearch({ sort: "newest", cursor: "c1" }, { includeCursor: true })).toBe("?sort=newest&cursor=c1");
  });

  it("is empty with no filters", () => {
    expect(toSearch({})).toBe("");
  });

  it("includes category and country", () => {
    expect(toSearch({ category: "tech", country: "GB" })).toBe("?category=tech&country=GB");
  });
});

describe("helpers", () => {
  it("counts filters but not search or sort", () => {
    expect(activeFilterCount({ q: "tea", sort: "newest", plan: "low_risk", country: "BD" })).toBe(2);
  });

  it("accepts only URL-safe slugs", () => {
    expect(isSlug("dhaka-tea-co")).toBe(true);
    expect(isSlug("../etc")).toBe(false);
    expect(isSlug("Dhaka")).toBe(false);
    expect(isSlug(3)).toBe(false);
  });
});

describe("countryFromSearch", () => {
  it("turns a country's name or code into its filter", () => {
    expect(countryFromSearch(" Bangladesh ", ["BD", "GB"])).toBe("BD");
    expect(countryFromSearch("gb", ["BD", "GB"])).toBe("GB");
    expect(countryFromSearch("tea", ["BD"])).toBeNull();
    expect(countryFromSearch("Bangladesh", ["GB"])).toBeNull();
  });
});
