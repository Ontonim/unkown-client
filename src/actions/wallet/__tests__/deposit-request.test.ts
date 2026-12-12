import { cancelDepositRequest, createDepositRequest, loadDepositRequest, startDepositToken, submitDepositTx } from "@/actions/wallet/wallet";
import { isApiConfigured } from "@/lib/api/config";
import { apiMock, useApiMock } from "@/test/api-mock";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

const TOKEN = "dt_eyJ1IjoidSJ9.c2lnbmF0dXJl";
const SECRET = "abababababababababababababababababababababababababababababababab";
/** SHA-256 of SECRET: only this goes with the amount */
const PROOF = "271a413bd339c5709fdceaec41f14f11e9fbfb5042d72d331c65f32b284cd09a";
const request = {
  id: "dr_1",
  asset: "USDT",
  network: "BEP20",
  address: "0x2222222222222222222222222222222222222222",
  amountCents: 10000,
  exactCents: 10000,
  exactAmount: "100.00",
  status: "open",
  expiresAt: "2026-12-10T10:10:00Z",
  createdAt: "2026-12-10T10:00:00Z",
};

describe("deposit token, request and TXID", () => {
  useApiMock();
  let log: jest.SpyInstance;
  beforeEach(() => {
    jest.mocked(isApiConfigured).mockReturnValue(true);
    log = jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  it("gets a token, asks for an address, submits the TXID and reads the request back", async () => {
    apiMock.succeedsWith({ token: TOKEN, network: "BEP20", asset: "USDT", expiresAt: "2026-12-10T10:30:00Z", minDepositCents: 2000 }, 201);
    await expect(startDepositToken("BEP20")).resolves.toMatchObject({ ok: true, data: { token: TOKEN } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/wallet/deposit-tokens", method: "POST", data: { network: "BEP20" } });

    apiMock.succeedsWith(request, 201);
    await expect(createDepositRequest("BEP20", 10000, TOKEN, SECRET)).resolves.toMatchObject({ ok: true, data: { exactAmount: "100.00", paidAt: null, failCode: null, refCode: null } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/wallet/deposit-requests", method: "POST", data: { network: "BEP20", amountCents: 10000, token: TOKEN, clientProof: PROOF } });

    apiMock.succeedsWith({ result: "failed", code: "amount_mismatch", message: "95 USDT arrived.", request: { ...request, failCode: "amount_mismatch" } });
    await expect(submitDepositTx("dr_1", TOKEN, "  0xabc  ", SECRET)).resolves.toMatchObject({ ok: true, data: { result: "failed", code: "amount_mismatch" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/wallet/deposit-requests/dr_1/submit", method: "POST", data: { token: TOKEN, txHash: "0xabc", clientSecret: SECRET } });

    apiMock.succeedsWith({ result: "review", message: "The admin checks it.", request: { ...request, refCode: "482U1j3A62", failCode: "needs_review" } });
    await expect(submitDepositTx("dr_1", TOKEN, "0xabc")).resolves.toMatchObject({ ok: true, data: { result: "review", request: { refCode: "482U1j3A62" } } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/wallet/deposit-requests/dr_1/submit", method: "POST", data: { token: TOKEN, txHash: "0xabc" } });

    apiMock.succeedsWith({ request });
    await expect(loadDepositRequest()).resolves.toMatchObject({ ok: true, data: { id: "dr_1" } });
    apiMock.succeedsWith({ request: null });
    await expect(loadDepositRequest()).resolves.toEqual({ ok: true, data: null });

    apiMock.succeedsWith(null, 204);
    await expect(cancelDepositRequest("dr_1")).resolves.toEqual({ ok: true, data: { id: "dr_1" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/wallet/deposit-requests/dr_1", method: "DELETE" });
  });

  it("checks input first, and moves the minimum under the amount", async () => {
    const calls = apiMock.callCount();
    await expect(startDepositToken("DOGE" as never)).resolves.toMatchObject({ ok: false });
    await expect(createDepositRequest("DOGE" as never, 10000, TOKEN, SECRET)).resolves.toMatchObject({ error: { fields: { network: expect.any(String) } } });
    await expect(createDepositRequest("TRC20", 0, TOKEN, SECRET)).resolves.toMatchObject({ error: { fields: { amount: expect.any(String) } } });
    await expect(createDepositRequest("TRC20", 10000, "nope", SECRET)).resolves.toMatchObject({ error: { fields: { token: expect.any(String) } } });
    await expect(createDepositRequest("TRC20", 10000, TOKEN, "short")).resolves.toMatchObject({ error: { fields: { token: expect.any(String) } } });
    await expect(submitDepositTx("dr_1", TOKEN, "abc", "NOT-HEX")).resolves.toMatchObject({ error: { fields: { token: expect.any(String) } } });
    await expect(submitDepositTx("../x", TOKEN, "abc")).resolves.toMatchObject({ ok: false });
    await expect(submitDepositTx("dr_1", "nope", "abc")).resolves.toMatchObject({ ok: false });
    await expect(submitDepositTx("dr_1", TOKEN, "   ")).resolves.toMatchObject({ error: { fields: { txHash: expect.any(String) } } });
    await expect(submitDepositTx("dr_1", TOKEN, "a".repeat(101))).resolves.toMatchObject({ error: { fields: { txHash: expect.any(String) } } });
    await expect(cancelDepositRequest("../x")).resolves.toMatchObject({ ok: false });
    expect(apiMock.callCount()).toBe(calls);

    apiMock.failsWith({ code: "below_minimum", message: "The smallest deposit is $20.00.", fields: { amountCents: "The smallest deposit is $20.00." } }, 422);
    await expect(createDepositRequest("TRC20", 500, TOKEN, SECRET)).resolves.toMatchObject({ ok: false, error: { fields: { amount: "The smallest deposit is $20.00." } } });
    apiMock.failsWith({ code: "deposits_busy" }, 503);
    await expect(createDepositRequest("TRC20", 10000, TOKEN, SECRET)).resolves.toMatchObject({ ok: false, error: { message: expect.stringMatching(/few minutes/) } });
    apiMock.failsWith({ code: "not_found" }, 404);
    await expect(cancelDepositRequest("dr_1")).resolves.toMatchObject({ ok: false });
    await expect(loadDepositRequest()).resolves.toMatchObject({ ok: false });
  });

  it("answers not connected without an API", async () => {
    jest.mocked(isApiConfigured).mockReturnValue(false);
    await expect(startDepositToken("TRC20")).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    await expect(createDepositRequest("TRC20", 10000, TOKEN, SECRET)).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    await expect(submitDepositTx("dr_1", TOKEN, "abc")).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    await expect(loadDepositRequest()).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    await expect(cancelDepositRequest("dr_1")).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
  });
});
