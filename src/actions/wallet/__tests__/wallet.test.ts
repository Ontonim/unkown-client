import {
  addWithdrawalAddress,
  confirmWithdrawal,
  confirmWithdrawalAddress,
  loadDepositAddress,
  loadTransactions,
  loadWalletActivity,
  quoteWithdrawal,
  removeWithdrawalAddress,
  requestWithdrawal,
} from "@/actions/wallet/wallet";
import { isApiConfigured } from "@/lib/api/config";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeTransaction, makeWalletSummary, makeWithdrawalAddress, makeWithdrawalQuote } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

const KEY = "7f1c9a52-3d4e-4b8a-9c11-2f6e5d4c3b2a";
const TRON = "TXYZ1234abcd5678efgh9112ijkm3456mn";
const newAddress = { label: " My Trust Wallet ", asset: "USDT" as const, network: "TRC20" as const, address: ` ${TRON} ` };

describe("wallet actions", () => {
  useApiMock();
  let log: jest.SpyInstance;
  beforeEach(() => {
    jest.mocked(isApiConfigured).mockReturnValue(true);
    log = jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  describe("reads", () => {
    it("loads a page of history with its filter and cursor", async () => {
      apiMock.succeedsWith({ data: [makeTransaction()], nextCursor: null });
      await expect(loadTransactions("deposit", "c2")).resolves.toEqual({ ok: true, data: { data: [makeTransaction()], nextCursor: null } });
      expect(apiMock.lastCall()).toEqual({ endpoint: "/wallet/transactions?type=deposit&cursor=c2" });
      await loadTransactions("all", null);
      expect(apiMock.lastCall()).toEqual({ endpoint: "/wallet/transactions" });
    });

    it("refuses an unknown filter or a bad cursor without calling the API", async () => {
      await expect(loadTransactions("fees" as never, null)).resolves.toMatchObject({ ok: false });
      await expect(loadTransactions("all", "")).resolves.toMatchObject({ ok: false });
      expect(apiMock.callCount()).toBe(0);
    });

    it("loads the summary and the latest five movements together", async () => {
      apiMock.respondsInSequence({ data: makeWalletSummary() }, { data: { data: [makeTransaction()], nextCursor: "c2" } });
      await expect(loadWalletActivity()).resolves.toEqual({ ok: true, data: { summary: makeWalletSummary(), latest: [makeTransaction()] } });
      expect(apiMock.raw.mock.calls.map((c) => c[0].endpoint)).toEqual(["/wallet/summary", "/wallet/transactions?limit=5"]);
    });

    it("fails the activity check when either read fails", async () => {
      apiMock.respondsInSequence({ error: { code: "server_error" } }, { data: { data: [], nextCursor: null } });
      await expect(loadWalletActivity()).resolves.toMatchObject({ ok: false, error: { code: "server_error" } });
      apiMock.raw.mockReset();
      apiMock.respondsInSequence({ data: makeWalletSummary() }, { error: { code: "server_error" } });
      await expect(loadWalletActivity()).resolves.toMatchObject({ ok: false, error: { code: "server_error" } });
    });

    it("loads a deposit address for an open coin and network only", async () => {
      const address = { asset: "USDT", network: "TRC20", address: TRON, memo: null, minDepositCents: 1000, confirmationsRequired: null };
      apiMock.succeedsWith(address);
      await expect(loadDepositAddress("USDT", "TRC20")).resolves.toEqual({ ok: true, data: address });
      expect(apiMock.lastCall()).toEqual({ endpoint: "/wallet/deposit-address?asset=USDT&network=TRC20" });
      await expect(loadDepositAddress("BTC" as never, "TRC20")).resolves.toMatchObject({ ok: false });
      expect(apiMock.callCount()).toBe(1);
    });
  });

  describe("withdraw", () => {
    it("gets a quote for an amount and address", async () => {
      apiMock.succeedsWith(makeWithdrawalQuote());
      await expect(quoteWithdrawal(101_990, "wa_1")).resolves.toEqual({ ok: true, data: makeWithdrawalQuote() });
      expect(apiMock.lastCall()).toEqual({ endpoint: "/wallet/withdrawals/quote?amountCents=101990&addressId=wa_1" });
    });

    it("refuses a bad amount or address before asking for a quote", async () => {
      await expect(quoteWithdrawal(10.5, "wa_1")).resolves.toMatchObject({ ok: false, error: { fields: { amount: expect.any(String) } } });
      await expect(quoteWithdrawal(0, "wa_1")).resolves.toMatchObject({ ok: false });
      await expect(quoteWithdrawal(100, "../x")).resolves.toMatchObject({ ok: false, error: { fields: { addressId: expect.any(String) } } });
      expect(apiMock.callCount()).toBe(0);
    });

    it("keeps the API's message for below_minimum, which names the amount", async () => {
      apiMock.failsWith({ code: "below_minimum", message: "The smallest withdrawal is $20.00" });
      await expect(quoteWithdrawal(100, "wa_1")).resolves.toMatchObject({ ok: false, error: { message: "The smallest withdrawal is $20.00" } });
    });

    it("asks for the withdrawal with an Idempotency-Key", async () => {
      apiMock.succeedsWith({ id: "wd_1" });
      const res = await requestWithdrawal({ amountCents: 101_990, addressId: "wa_1", quoteId: "q_1" }, KEY);
      expect(res).toEqual({ ok: true, data: { id: "wd_1" } });
      expect(apiMock.lastCall()).toEqual({
        endpoint: "/wallet/withdrawals",
        method: "POST",
        data: { amountCents: 101_990, addressId: "wa_1", quoteId: "q_1" },
        idempotencyKey: KEY,
      });
    });

    it("refuses a withdrawal with a bad amount, address, quote or key", async () => {
      const good = { amountCents: 101_990, addressId: "wa_1", quoteId: "q_1" };
      await expect(requestWithdrawal({ ...good, amountCents: -1 }, KEY)).resolves.toMatchObject({ ok: false });
      await expect(requestWithdrawal({ ...good, addressId: "" }, KEY)).resolves.toMatchObject({ ok: false });
      await expect(requestWithdrawal({ ...good, quoteId: "q 1" }, KEY)).resolves.toMatchObject({ ok: false });
      await expect(requestWithdrawal(good, "not-a-key")).resolves.toMatchObject({ ok: false });
      await expect(requestWithdrawal(null as never, KEY)).resolves.toMatchObject({ ok: false });
      expect(apiMock.callCount()).toBe(0);
    });

    it("explains a quote that ran out and an address still cooling off", async () => {
      apiMock.failsWith({ code: "quote_expired" });
      await expect(requestWithdrawal({ amountCents: 100, addressId: "wa_1", quoteId: "q_1" }, KEY)).resolves.toMatchObject({
        ok: false,
        error: { code: "quote_expired", message: "The fees changed. Check the new amount." },
      });
      apiMock.failsWith({ code: "address_cooling_off" });
      await expect(requestWithdrawal({ amountCents: 100, addressId: "wa_1", quoteId: "q_1" }, KEY)).resolves.toMatchObject({
        error: { message: expect.stringMatching(/isn't ready/) },
      });
    });

    it("confirms with the SMS code and answers with the withdrawal", async () => {
      const tx = makeTransaction({ id: "wd_1", type: "withdrawal", amountCents: -101_990 });
      apiMock.succeedsWith(tx);
      await expect(confirmWithdrawal("wd_1", "123456")).resolves.toEqual({ ok: true, data: tx });
      expect(apiMock.lastCall()).toEqual({ endpoint: "/wallet/withdrawals/wd_1/confirm", method: "POST", data: { code: "123456" } });
    });

    it("checks the code before sending it, and explains a wrong one", async () => {
      await expect(confirmWithdrawal("wd_1", "12ab")).resolves.toMatchObject({ ok: false, error: { fields: { code: expect.any(String) } } });
      await expect(confirmWithdrawal("wd 1", "123456")).resolves.toMatchObject({ ok: false });
      expect(apiMock.callCount()).toBe(0);
      apiMock.failsWith({ code: "invalid_otp", attemptsLeft: 2 });
      await expect(confirmWithdrawal("wd_1", "123456")).resolves.toMatchObject({
        ok: false,
        error: { message: expect.stringMatching(/code isn't right/), attemptsLeft: 2 },
      });
    });
  });

  describe("withdrawal addresses", () => {
    it("adds an address, trimmed, with an Idempotency-Key", async () => {
      apiMock.succeedsWith({ id: "wa_2" });
      await expect(addWithdrawalAddress(newAddress, KEY)).resolves.toEqual({ ok: true, data: { id: "wa_2" } });
      expect(apiMock.lastCall()).toEqual({
        endpoint: "/withdrawal-addresses",
        method: "POST",
        data: { label: "My Trust Wallet", asset: "USDT", network: "TRC20", address: TRON },
        idempotencyKey: KEY,
      });
    });

    it("checks the address for its network before sending", async () => {
      const res = await addWithdrawalAddress({ ...newAddress, network: "ERC20" }, KEY);
      expect(res).toMatchObject({ ok: false, error: { fields: { address: "This isn't a valid Ethereum (ERC-20) address." } } });
      await expect(addWithdrawalAddress(newAddress, "")).resolves.toMatchObject({ ok: false });
      expect(apiMock.callCount()).toBe(0);
    });

    it("puts the API's invalid_address on the address field", async () => {
      apiMock.failsWith({ code: "invalid_address" });
      await expect(addWithdrawalAddress(newAddress, KEY)).resolves.toMatchObject({
        ok: false,
        error: { fields: { address: "This isn't a valid address for that network." } },
      });
      apiMock.failsWith({ code: "invalid_address", fields: { address: "Checksum failed." } });
      await expect(addWithdrawalAddress(newAddress, KEY)).resolves.toMatchObject({ error: { fields: { address: "Checksum failed." } } });
    });

    it("explains a duplicate address", async () => {
      apiMock.failsWith({ code: "duplicate_address" });
      await expect(addWithdrawalAddress(newAddress, KEY)).resolves.toMatchObject({
        error: { message: "You've already saved this address for this coin and network." },
      });
    });

    it("confirms the address with the SMS code", async () => {
      apiMock.succeedsWith(makeWithdrawalAddress({ status: "cooling_off" }));
      await expect(confirmWithdrawalAddress("wa_1", "123456")).resolves.toMatchObject({ ok: true, data: { status: "cooling_off" } });
      expect(apiMock.lastCall()).toEqual({ endpoint: "/withdrawal-addresses/wa_1/confirm", method: "POST", data: { code: "123456" } });
      await expect(confirmWithdrawalAddress("", "123456")).resolves.toMatchObject({ ok: false });
      await expect(confirmWithdrawalAddress("wa_1", "1")).resolves.toMatchObject({ ok: false });
    });

    it("removes an address", async () => {
      apiMock.succeedsWith(undefined, 204);
      await expect(removeWithdrawalAddress("wa_1")).resolves.toEqual({ ok: true, data: { id: "wa_1" } });
      expect(apiMock.lastCall()).toEqual({ endpoint: "/withdrawal-addresses/wa_1", method: "DELETE" });
      apiMock.failsWith({ code: "not_found", message: "Not found." }, 404);
      await expect(removeWithdrawalAddress("wa_1")).resolves.toMatchObject({ ok: false, error: { message: "Not found." } });
      await expect(removeWithdrawalAddress("wa/1")).resolves.toMatchObject({ ok: false });
    });
  });

  it("says 'not connected' for every write without an API", async () => {
    jest.mocked(isApiConfigured).mockReturnValue(false);
    const results = await Promise.all([
      quoteWithdrawal(100, "wa_1"),
      requestWithdrawal({ amountCents: 100, addressId: "wa_1", quoteId: "q_1" }, KEY),
      confirmWithdrawal("wd_1", "123456"),
      addWithdrawalAddress(newAddress, KEY),
      confirmWithdrawalAddress("wa_1", "123456"),
      removeWithdrawalAddress("wa_1"),
    ]);
    for (const res of results) expect(res).toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    expect(apiMock.callCount()).toBe(0);
  });
});
