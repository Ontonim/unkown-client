import { TRUST_CHECKS, addressText, legalStructureLabel, siteName, socialPages, trustSummary, webUrl } from "@/lib/browse/trust";
import { makeCompanyDetail } from "@/test/factories";

describe("company trust profile", () => {
  it("names legal structures, reading unknown ones as words", () => {
    expect(legalStructureLabel("private_limited")).toBe("Private limited company");
    expect(legalStructureLabel("cooperative_society")).toBe("Cooperative society");
    expect(legalStructureLabel(null)).toBeNull();
  });

  it("writes the address from whatever parts were given", () => {
    expect(addressText({ line: "House 12, Road 5", city: "Dhaka", postalCode: "1212", country: "BD" })).toBe("House 12, Road 5, Dhaka 1212, Bangladesh");
    expect(addressText({ line: null, city: "Dhaka", postalCode: null, country: null })).toBe("Dhaka");
    expect(addressText({ line: null, city: null, postalCode: null, country: null })).toBeNull();
  });

  it("lists social pages in a fixed order", () => {
    expect(socialPages({ x: "https://x.com/t", linkedin: "https://l.in/t" }).map((s) => s.label)).toEqual(["LinkedIn", "X"]);
    expect(socialPages({})).toEqual([]);
  });

  it("shortens a web address for display", () => {
    expect(siteName("https://www.dhakatea.example/about")).toBe("dhakatea.example");
    expect(siteName("not a url")).toBe("not a url");
  });

  it("counts the checks done", () => {
    expect(trustSummary(makeCompanyDetail())).toEqual({ done: 2, total: TRUST_CHECKS.length, complete: false });
    expect(trustSummary(makeCompanyDetail({ trustChecks: TRUST_CHECKS.map((c) => c.id) }))).toMatchObject({ complete: true });
  });
});

describe("webUrl", () => {
  it("keeps only web addresses", () => {
    expect(webUrl("https://dhakatea.example")).toBe("https://dhakatea.example");
    expect(webUrl("javascript:alert(1)")).toBeNull();
    expect(webUrl(null)).toBeNull();
  });
});
