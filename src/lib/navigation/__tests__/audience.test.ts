import { audienceOf } from "@/lib/navigation/audience";

describe("audienceOf", () => {
  it.each(["/companies", "/companies/apply"])("treats %p as the companies side", (path) => {
    expect(audienceOf(path)).toBe("companies");
  });

  it.each(["/", "/opportunities", "/fees", null])("treats %p as the investors side", (path) => {
    expect(audienceOf(path)).toBe("investors");
  });
});
