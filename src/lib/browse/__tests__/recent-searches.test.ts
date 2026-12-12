/** @jest-environment jsdom */
import { addRecentSearch, cleanSearch, exploreHref, readRecentSearches, writeRecentSearches, RECENT_SEARCHES_KEY } from "../recent-searches";

describe("recent searches", () => {
  beforeEach(() => localStorage.clear());

  it("tidies a typed search", () => {
    expect(cleanSearch("  solar   farms ")).toBe("solar farms");
    expect(cleanSearch("x".repeat(150))).toHaveLength(100);
  });

  it("puts the newest first, without duplicates, and keeps five", () => {
    expect(addRecentSearch(["tea", "Rice"], "rice")).toEqual(["rice", "tea"]);
    expect(addRecentSearch(["a", "b", "c", "d", "e"], "f")).toEqual(["f", "a", "b", "c", "d"]);
    expect(addRecentSearch(["a"], "   ")).toEqual(["a"]);
  });

  it("builds the Explore address", () => {
    expect(exploreHref(" green tea ")).toBe("/app/explore?q=green%20tea");
    expect(exploreHref("")).toBe("/app/explore");
  });

  it("reads back what was saved and ignores junk", () => {
    writeRecentSearches(["tea"]);
    expect(readRecentSearches()).toEqual(["tea"]);
    localStorage.setItem(RECENT_SEARCHES_KEY, "{not json");
    expect(readRecentSearches()).toEqual([]);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(["ok", 3, ""]));
    expect(readRecentSearches()).toEqual(["ok"]);
    writeRecentSearches([]);
    expect(localStorage.getItem(RECENT_SEARCHES_KEY)).toBeNull();
  });
});
