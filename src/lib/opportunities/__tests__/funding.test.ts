import { fundedPercent } from "@/lib/opportunities/funding";

describe("fundedPercent", () => {
  it("returns the whole percent raised", () => {
    expect(fundedPercent({ raised: 250, targetRaise: 1_000 })).toBe(25);
  });

  it("rounds to the nearest percent", () => {
    expect(fundedPercent({ raised: 2, targetRaise: 3 })).toBe(67);
  });

  it("caps at 100 when a round is oversubscribed", () => {
    expect(fundedPercent({ raised: 1_500, targetRaise: 1_000 })).toBe(100);
  });
});
