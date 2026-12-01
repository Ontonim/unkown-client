import { PULL_MAX, PULL_THRESHOLD, pullDistance } from "@/lib/ui/pull";

describe("pullDistance", () => {
  it("is 0 for no pull, an upward pull or a broken value", () => {
    expect(pullDistance(0)).toBe(0);
    expect(pullDistance(-40)).toBe(0);
    expect(pullDistance(Number.NaN)).toBe(0);
  });

  it("follows the finger at half speed", () => {
    expect(pullDistance(50)).toBe(25);
    expect(pullDistance(PULL_THRESHOLD * 2)).toBe(PULL_THRESHOLD);
  });

  it("stops at the maximum", () => {
    expect(pullDistance(1_000)).toBe(PULL_MAX);
  });
});
