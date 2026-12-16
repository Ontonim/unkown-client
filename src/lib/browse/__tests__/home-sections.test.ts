import { pickHomeSections, rankByEstimate } from "@/lib/browse/home-sections";
import type { ProductSummary } from "@/types/browse";

const p = (slug: string, estimate: [number, number] | null = [1, 2]): ProductSummary => ({
  slug,
  name: slug,
  imageUrl: null,
  images: [],
  category: "food_and_drink",
  company: { slug: "co", name: "Co", logoUrl: null, countries: ["BD"] },
  plans: ["low_risk"],
  estimate: estimate && { minPercent: estimate[0], maxPercent: estimate[1], basis: "history_90d" },
  unitsSold30d: 0,
  campaign: {
    status: "live",
    currency: "USD",
    targetCapCents: 100,
    poolCents: 0,
    investorCount: 0,
    startsAt: "2026-01-01T00:00:00Z",
    endsAt: "2026-12-31T00:00:00Z",
  },
  watched: false,
  funding: null,
});

const slugs = (ps: ProductSummary[] | null) => ps?.map((x) => x.slug) ?? null;

describe("rankByEstimate", () => {
  it("ranks by the middle of the range and drops ranges that could be a loss", () => {
    const ranked = rankByEstimate([p("wide", [-0.5, 3.4]), p("tight", [3.3, 3.5]), p("mid", [1.5, 1.6]), p("none", null)]);
    expect(slugs(ranked)).toEqual(["tight", "mid"]);
  });

  it("breaks a tie on the lower bound", () => {
    expect(slugs(rankByEstimate([p("a", [1, 5]), p("b", [2, 4])]))).toEqual(["b", "a"]);
  });
});

describe("pickHomeSections", () => {
  const [a, b, c, d] = ["a", "b", "c", "d"].map((s) => p(s));

  it("shows a small catalogue once instead of in every section", () => {
    const all = [a, b, c, d];
    const s = pickHomeSections({ closing: all, funded: all, estimate: all, newest: all }, ["a"]);
    expect(slugs(s.closing)).toEqual(["b", "c", "d"]);
    expect(s.funded).toBeNull();
    expect(s.estimate).toBeNull();
    expect(s.newest).toBeNull();
  });

  it("keeps a ranked list whole when it adds at least two new products", () => {
    const s = pickHomeSections({ closing: [a, b], funded: [a, c, d], estimate: [], newest: [] }, []);
    expect(slugs(s.closing)).toEqual(["a", "b"]);
    expect(slugs(s.funded)).toEqual(["a", "c", "d"]);
  });

  it("hides a section that would add only one new product", () => {
    const s = pickHomeSections({ closing: [a, b], funded: [], estimate: [], newest: [a, b, c] }, []);
    expect(s.newest).toBeNull();
  });

  it("still shows a catalogue of one", () => {
    const s = pickHomeSections({ closing: [a], funded: [a], estimate: [a], newest: [a] }, []);
    expect(slugs(s.closing)).toEqual(["a"]);
    expect(s.newest).toBeNull();
  });
});
