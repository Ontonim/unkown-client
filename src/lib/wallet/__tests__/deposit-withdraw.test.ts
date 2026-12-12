/** @jest-environment jsdom */
import {
  depositHref,
  depositStart,
  depositUpdates,
  forgetDepositToken,
  formatRefCode,
  newDepositSecret,
  parseDepositQuery,
  readDepositSecret,
  saveDepositToken,
  sharedMinimum,
} from "@/lib/wallet/deposit";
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
    expect(parseDepositQuery({ asset: "USDT" })).toEqual({});
    expect(parseDepositQuery({ asset: "DOGE", network: "TRC20" })).toEqual({});
  });

  it("keeps the coin and network the investor picked, together", () => {
    expect(parseDepositQuery({ asset: "USDT", network: "TRC20" })).toEqual({ asset: "USDT", network: "TRC20" });
    expect(depositHref({ asset: "USDC", network: "BEP20" })).toBe("/app/wallet/deposit?asset=USDC&network=BEP20");
  });

  it("builds the link back", () => {
    expect(depositHref()).toBe("/app/wallet/deposit");
    expect(depositHref({ needCents: 35_000, product: "tea-co" })).toBe("/app/wallet/deposit?need=35000&product=tea-co");
  });
});

describe("depositStart", () => {
  const options = [
    makeDepositOption({ network: "TRC20", depositsOpen: false }),
    makeDepositOption({ network: "ERC20" }),
    makeDepositOption({ asset: "USDC", network: "BEP20" }),
  ];

  it("starts on the first open coin and never picks the network", () => {
    expect(depositStart(options)).toEqual({ asset: "USDT", network: null });
  });

  it("returns to a pair the investor picked, if it is still open", () => {
    expect(depositStart(options, { asset: "USDC", network: "BEP20" })).toEqual({ asset: "USDC", network: "BEP20" });
    expect(depositStart(options, { asset: "USDT", network: "TRC20" })).toEqual({ asset: "USDT", network: null });
  });

  it("is null when every deposit is paused", () => {
    expect(depositStart([makeDepositOption({ depositsOpen: false })])).toBeNull();
    expect(depositStart([])).toBeNull();
  });
});

describe("sharedMinimum", () => {
  it("says the minimum once when every open network has the same one", () => {
    const same = [makeDepositOption({ network: "TRC20", minDepositCents: 2000 }), makeDepositOption({ network: "ERC20", minDepositCents: 2000 })];
    expect(sharedMinimum(same, "USDT")).toBe(2000);
    expect(sharedMinimum([...same, makeDepositOption({ network: "BEP20", minDepositCents: 500 })], "USDT")).toBeNull();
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

describe("deposit reference and browser secret", () => {
  it("groups the reference in fours", () => {
    expect(formatRefCode("482U1j3A62")).toBe("482U 1j3A 62");
    expect(formatRefCode("abcd1234")).toBe("abcd 1234");
  });

  it("makes a new 64-hex secret each time, kept in this tab with the token and cleared together", () => {
    const a = newDepositSecret();
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(newDepositSecret()).not.toBe(a);
    saveDepositToken("dr_9", "dt_x.y", a);
    expect(readDepositSecret("dr_9")).toBe(a);
    forgetDepositToken("dr_9");
    expect(readDepositSecret("dr_9")).toBeNull();
    window.sessionStorage.clear();
  });

  it("reads nothing when storage is off", () => {
    const get = jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(readDepositSecret("dr_9")).toBeNull();
    get.mockRestore();
  });
});
