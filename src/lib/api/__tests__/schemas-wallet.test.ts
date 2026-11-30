import {
  depositAddress,
  depositOptions,
  pendingConfirmation,
  transactionPage,
  walletTransaction,
  withdrawalAddress,
  withdrawalAddressList,
  withdrawalQuote,
} from "@/lib/api/schemas/wallet";
import { makeDepositOption, makeTransaction, makeWithdrawalAddress, makeWithdrawalQuote } from "@/test/factories";

describe("wallet decoders", () => {
  let log: jest.SpyInstance;
  beforeEach(() => {
    log = jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  it("reads deposit options and hides coins and networks the app doesn't know", () => {
    const body = {
      currency: "USD",
      options: [makeDepositOption(), makeDepositOption({ asset: "BTC" as never }), makeDepositOption({ network: "SOL" as never }), { asset: "USDC" }],
    };
    const result = depositOptions(body);
    expect(result).toEqual({ ok: true, value: { currency: "USD", options: [makeDepositOption()] } });
    // The broken item is dropped and logged; unknown pairs are hidden without noise.
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).toMatch(/dropped deposit option: \$\.options\[3\]/);
  });

  it("reads a deposit address and refuses an unknown network", () => {
    const address = { asset: "USDT", network: "TRC20", address: "T1", memo: null, minDepositCents: 1000, confirmationsRequired: null };
    expect(depositAddress(address)).toEqual({ ok: true, value: address });
    expect(depositAddress({ ...address, network: "SOL" })).toMatchObject({ ok: false, path: "$.network" });
  });

  it("reads a transaction and keeps an unknown coin as sent", () => {
    const tx = makeTransaction({ crypto: { ...makeTransaction().crypto!, asset: "DAI", network: "SOL" } });
    expect(walletTransaction(tx)).toEqual({ ok: true, value: tx });
  });

  it("maps an unknown type to other and an unknown status to pending", () => {
    const result = walletTransaction({ ...makeTransaction(), type: "bonus", status: "on_hold", crypto: null });
    expect(result).toMatchObject({ ok: true, value: { type: "other", status: "pending" } });
  });

  it("keeps only https explorer links", () => {
    const crypto = { ...makeTransaction().crypto!, explorerUrl: "javascript:alert(1)" };
    expect(walletTransaction(makeTransaction({ crypto }))).toMatchObject({ ok: true, value: { crypto: { explorerUrl: null } } });
    const safe = { ...crypto, explorerUrl: "https://tronscan.org/#/transaction/a1" };
    expect(walletTransaction(makeTransaction({ crypto: safe }))).toMatchObject({ ok: true, value: { crypto: { explorerUrl: safe.explorerUrl } } });
  });

  it("refuses money that isn't whole cents", () => {
    expect(walletTransaction({ ...makeTransaction(), amountCents: 10.5 })).toMatchObject({ ok: false, path: "$.amountCents" });
  });

  it("drops one broken row from a page of history and keeps the rest", () => {
    const result = transactionPage({ data: [makeTransaction(), { id: "bad" }], nextCursor: "c2" });
    expect(result).toEqual({ ok: true, value: { data: [makeTransaction()], nextCursor: "c2" } });
    expect(log.mock.calls[0][0]).toMatch(/dropped transaction: \$\.data\[1\]/);
  });

  it("reads a withdrawal quote", () => {
    expect(withdrawalQuote(makeWithdrawalQuote())).toEqual({ ok: true, value: makeWithdrawalQuote() });
    expect(withdrawalQuote({ ...makeWithdrawalQuote(), feeCents: "50" })).toMatchObject({ ok: false, path: "$.feeCents" });
  });

  it("reads an address, treating an unknown status as cooling off", () => {
    expect(withdrawalAddress(makeWithdrawalAddress())).toEqual({ ok: true, value: makeWithdrawalAddress() });
    expect(withdrawalAddress({ ...makeWithdrawalAddress(), status: "verified" })).toMatchObject({ ok: true, value: { status: "cooling_off" } });
  });

  it("reads the address list as a page or a bare list", () => {
    const list = [makeWithdrawalAddress()];
    expect(withdrawalAddressList({ data: list, nextCursor: null })).toEqual({ ok: true, value: list });
    expect(withdrawalAddressList(list)).toEqual({ ok: true, value: list });
    expect(withdrawalAddressList({ items: list })).toMatchObject({ ok: false });
  });

  it("reads the id a code confirms, and nothing else", () => {
    expect(pendingConfirmation({ id: "wd_1", status: "awaiting_code" })).toEqual({ ok: true, value: { id: "wd_1" } });
    expect(pendingConfirmation({})).toMatchObject({ ok: false, path: "$.id" });
  });
});
