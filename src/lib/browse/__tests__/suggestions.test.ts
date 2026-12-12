import { buildSuggestions, splitMatch } from "../suggestions";
import { makeProductSummary } from "@/test/factories";

describe("search suggestions", () => {
  const tea = makeProductSummary();
  const chai = makeProductSummary({ slug: "dhaka-tea-co-chai", name: "Masala chai" });

  it("lists the matching products with their company and category", () => {
    const out = buildSuggestions([tea], "blend");
    expect(out).toEqual([
      {
        kind: "product",
        key: "p:dhaka-tea-co-premium-blend",
        label: "Premium tea blend",
        detail: "Dhaka Tea Co · Food and drink",
        href: "/app/products/dhaka-tea-co-premium-blend",
        initials: "PT",
      },
    ]);
  });

  it("adds the company once when its name matches", () => {
    const out = buildSuggestions([tea, chai], "tea");
    expect(out.filter((s) => s.kind === "company")).toEqual([
      expect.objectContaining({ label: "Dhaka Tea Co", href: "/app/companies/dhaka-tea-co", detail: "Company" }),
    ]);
  });

  it("adds a matching category that opens Explore filtered to it", () => {
    const out = buildSuggestions([tea], "food");
    expect(out.at(-1)).toMatchObject({ kind: "category", label: "Food and drink", href: "/app/explore?category=food_and_drink" });
  });

  it("caps the products and returns nothing for an empty term", () => {
    const many = Array.from({ length: 8 }, (_, i) => makeProductSummary({ slug: `p${i}`, name: `Item ${i}` }));
    expect(buildSuggestions(many, "item").filter((s) => s.kind === "product")).toHaveLength(5);
    expect(buildSuggestions([tea], "  ")).toEqual([]);
  });

  it("splits a label around the typed text, any case", () => {
    expect(splitMatch("Premium tea blend", "TEA")).toEqual({ before: "Premium ", match: "tea", after: " blend" });
    expect(splitMatch("Premium", "zz")).toEqual({ before: "Premium", match: "", after: "" });
  });
});
