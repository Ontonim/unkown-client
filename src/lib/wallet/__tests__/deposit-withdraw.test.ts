import { depositHref, depositUpdates, firstOpen, parseDepositQuery } from "@/lib/wallet/deposit";
import { addressUse, newAddressHref, quoteExpired } from "@/lib/wallet/withdraw";
import { makeDepositOption, makeTransaction, makeWithdrawalAddress } from "@/test/factories";

describe("deposit query", () => {
  it("keeps a valid amount and product from Invest", () => {
    expect(parseDepositQuery({ need: "35000", product: "tea-co" })).toEqual({ needCents: 35_000, product: "tea-co" });
    expect(parseDepositQuery({ need: ["500", "9"] })).toEqual({ needCents: 500 });
  });

  it("drops bad values", () => {
    expect(parseDepositQuery({ need: "-1", product: "../x" })).toEqual({});
    expect(parseDepositQuery({ need: "1.5" })).toEqual({});
    expect(parseDepositQuery({ need: "99999999999999" })).toEqual({});
    expect(parseDepositQuery({})).toEqual({});
  });

  it("builds the link back", () => {
    expect(depositHref()).toBe("/app/wallet/deposit");
    expect(depositHref({ needCents: 35_000, product: "tea-co" })).toBe("/app/wallet/deposit?need=35000&product=tea-co");
  });
});

describe("firstOpen", () => {
  it("starts on the first pair open for deposits", () => {
    const options = [
      makeDepositOption({ network: "TRC20", depositsOpen: false }),
      makeDepositOption({ network: "ERC20" }),
    ];
    expect(firstOpen(options)).toEqual({ asset: "USDT", network: "ERC20" });
  });

  it("is null when every deposit is paused", () => {
    expect(firstOpen([makeDepositOption({ depositsOpen: false })])).toBeNull();
    expect(firstOpen([])).toBeNull();
  });
});

describe("depositUpdates", () => {
  const since = "2026-11-30T15:00:00.000Z";

  it("finds deposits on their way and those received since the screen opened", () => {
    const pending = makeTransaction({ id: "p" });
    const fresh = makeTransaction({ id: "f", status: "completed", completedAt: "2026-11-30T15:05:00.000Z" });
    const old = makeTransaction({ id: "o", status: "completed", completedAt: "2026-11-29T10:00:00.000Z" });
    const noCompletedAt = makeTransaction({ id: "n", status: "completed", createdAt: "2026-11-30T15:01:00.000Z", completedAt: null });
    const payout = makeTransaction({ id: "x", type: "payout", status: "pending" });

    const result = depositUpdates([pending, fresh, old, noCompletedAt, payout], since);
    expect(result.onTheWay.map((t) => t.id)).toEqual(["p"]);
    expect(result.received.map((t) => t.id)).toEqual(["f", "n"]);
  });
});

describe("addressUse", () => {
  const now = new Date(2026, 10, 30, 10, 0);
  const options = [makeDepositOption({ minWithdrawalCents: 2_000 })];

  it("allows a ready address on an open network, with its minimum", () => {
    expect(addressUse(makeWithdrawalAddress(), options, now)).toEqual({ usable: true, minCents: 2_000 });
  });

  it("says when a cooling-off address is ready", () => {
    const address = makeWithdrawalAddress({ status: "cooling_off", readyAt: new Date(2026, 11, 1, 15, 17).toISOString() });
    expect(addressUse(address, options, now)).toEqual({ usable: false, reason: "Ready from 3:17 pm tomorrow" });
  });

  it("blocks a network that is paused or not offered", () => {
    expect(addressUse(makeWithdrawalAddress(), [makeDepositOption({ withdrawalsOpen: false })], now)).toMatchObject({ usable: false });
    expect(addressUse(makeWithdrawalAddress({ network: "ERC20" }), options, now)).toMatchObject({ usable: false });
  });

  it("uses the default clock when none is given", () => {
    expect(addressUse(makeWithdrawalAddress(), options)).toMatchObject({ usable: true });
  });
});

describe("withdraw helpers", () => {
  it("links the new-address form back to where it came from", () => {
    expect(newAddressHref("withdraw")).toBe("/app/wallet/addresses/new?from=withdraw");
    expect(newAddressHref("addresses")).toBe("/app/wallet/addresses/new");
  });

  it("knows when a quote has run out", () => {
    const quote = { expiresAt: "2026-11-30T15:32:00.000Z" };
    expect(quoteExpired(quote, Date.parse("2026-11-30T15:31:59.000Z"))).toBe(false);
    expect(quoteExpired(quote, Date.parse("2026-11-30T15:32:00.000Z"))).toBe(true);
    expect(quoteExpired({ expiresAt: "2999-01-01T00:00:00Z" })).toBe(false);
  });
});
