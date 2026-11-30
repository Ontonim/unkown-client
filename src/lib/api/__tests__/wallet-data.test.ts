import { isApiConfigured } from "@/lib/api/config";
import {
  getDepositAddress,
  getDepositOptions,
  getTransaction,
  getTransactions,
  getWithdrawalAddresses,
  transactionsPath,
} from "@/lib/api/wallet-data";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeTransaction } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

describe("wallet data", () => {
  useApiMock();
  let log: jest.SpyInstance;
  beforeEach(() => {
    jest.mocked(isApiConfigured).mockReturnValue(true);
    log = jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  it("builds the history query", () => {
    expect(transactionsPath("all")).toBe("/wallet/transactions");
    expect(transactionsPath("deposit", "c 2", 5)).toBe("/wallet/transactions?type=deposit&cursor=c+2&limit=5");
  });

  it("reads each endpoint at its path", async () => {
    apiMock.succeedsWith({});
    const calls: Array<[() => Promise<unknown>, string]> = [
      [() => getTransactions("payout"), "/wallet/transactions?type=payout"],
      [() => getTransaction("txn/1"), "/wallet/transactions/txn%2F1"],
      [() => getDepositOptions(), "/wallet/deposit-options"],
      [() => getDepositAddress("USDT", "TRC20"), "/wallet/deposit-address?asset=USDT&network=TRC20"],
      [() => getWithdrawalAddresses(), "/withdrawal-addresses"],
    ];
    for (const [call, endpoint] of calls) {
      await call();
      expect(apiMock.lastCall()).toEqual({ endpoint });
    }
  });

  it("returns a checked transaction", async () => {
    apiMock.succeedsWith(makeTransaction());
    await expect(getTransaction("txn_1")).resolves.toMatchObject({ ok: true, data: makeTransaction() });
  });

  it("turns a wrong shape into a contract error", async () => {
    apiMock.succeedsWith({ data: "nope" });
    await expect(getTransactions("all")).resolves.toMatchObject({ ok: false, error: { code: "contract_mismatch" } });
  });

  it("says 'not connected' without an API", async () => {
    jest.mocked(isApiConfigured).mockReturnValue(false);
    await expect(getDepositOptions()).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    expect(apiMock.callCount()).toBe(0);
  });
});
