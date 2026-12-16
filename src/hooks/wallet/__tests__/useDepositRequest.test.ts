/** @jest-environment jsdom */
import { cancelDepositRequest, createDepositRequest, loadDepositAddress, loadDepositRequest, startDepositToken, submitDepositTx } from "@/actions/wallet/wallet";
import { useDepositRequest } from "@/hooks/wallet/useWallet";
import { useDepositFlow } from "@/hooks/wallet/useWalletScreens";
import { makeDepositOption } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";
import type { DepositRequest } from "@/types/wallet";

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));
jest.mock("@/actions/wallet/wallet", () => ({
  createDepositRequest: jest.fn(),
  loadDepositRequest: jest.fn(),
  cancelDepositRequest: jest.fn(),
  loadDepositAddress: jest.fn(),
  startDepositToken: jest.fn(),
  submitDepositTx: jest.fn(),
}));

const TOKEN = "dt_payload.sig";
const SECRET = "cd".repeat(32);

const ok = <T,>(data: T) => ({ ok: true as const, data });
const fail = (code: string, message: string, fields?: Record<string, string>) => ({ ok: false as const, error: { code, message, status: 422, ...(fields ? { fields } : {}) } });
const request = (over: Partial<DepositRequest> = {}): DepositRequest => ({
  id: "dr_1",
  asset: "USDT",
  network: "TRC20",
  address: "TJRabPrwbZy45sbavfcjinPJC18kjpRTv8",
  amountCents: 10000,
  exactCents: 10000,
  exactAmount: "100.00",
  status: "open",
  expiresAt: "2026-12-10T11:00:00Z",
  createdAt: "2026-12-10T10:00:00Z",
  paidAt: null,
  transactionId: null,
  txHash: null,
  explorerUrl: null,
  failCode: null,
  failNote: null,
  refCode: "482U1j3A62",
  ...over,
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(loadDepositRequest).mockResolvedValue(ok(null));
  jest.mocked(cancelDepositRequest).mockResolvedValue(ok({ id: "dr_1" }));
  jest.mocked(startDepositToken).mockResolvedValue(ok({ token: TOKEN, network: "TRC20" as const, asset: "USDT" as const, expiresAt: "2026-12-10T10:30:00Z", minDepositCents: 2000 }));
  window.sessionStorage.clear();
});

describe("useDepositRequest", () => {
  it("shows an open one from before, and nothing when there is none or it is off", async () => {
    jest.mocked(loadDepositRequest).mockResolvedValueOnce(ok(request()));
    const { result } = renderHook(() => useDepositRequest(true));
    await act(async () => {});
    expect(result.current.request?.id).toBe("dr_1");
    expect(result.current.checked).toBe(true);

    jest.mocked(loadDepositRequest).mockResolvedValueOnce(ok(request({ status: "expired" })));
    const old = renderHook(() => useDepositRequest(true));
    await act(async () => {});
    expect(old.result.current.request).toBeNull();

    const off = renderHook(() => useDepositRequest(false));
    expect(off.result.current.request).toBeNull();
  });

  it("checks the amount, then creates the request with the network's token", async () => {
    const { result } = renderHook(() => useDepositRequest(true));
    await act(async () => {});
    await act(async () => {
      await result.current.begin("TRC20");
    });
    expect(startDepositToken).toHaveBeenCalledWith("TRC20");
    await act(() => result.current.create("TRC20", { preventDefault: jest.fn() }));
    expect(result.current.fieldError).toMatch(/Enter an amount/);
    expect(createDepositRequest).not.toHaveBeenCalled();

    jest.mocked(createDepositRequest).mockResolvedValueOnce(fail("below_minimum", "Too small.", { amount: "The smallest deposit is $20.00." }));
    act(() => result.current.setAmountText("5"));
    await act(() => result.current.create("TRC20"));
    expect(result.current.fieldError).toBe("The smallest deposit is $20.00.");

    jest.mocked(createDepositRequest).mockResolvedValueOnce(fail("deposits_busy", "Try again in a few minutes."));
    act(() => result.current.setAmountText("100"));
    await act(() => result.current.create("TRC20"));
    expect(result.current.error).toBe("Try again in a few minutes.");

    // The token ran out: a new one, once, then the request
    jest.mocked(createDepositRequest).mockResolvedValueOnce(fail("bad_deposit_token", "Expired.")).mockResolvedValueOnce(ok(request()));
    await act(() => result.current.create("TRC20"));
    expect(startDepositToken).toHaveBeenCalledTimes(2);
    // The browser's own secret (64 hex) goes with the amount and stays in this tab for Submit
    expect(createDepositRequest).toHaveBeenLastCalledWith("TRC20", 10000, TOKEN, expect.stringMatching(/^[0-9a-f]{64}$/));
    const secret = jest.mocked(createDepositRequest).mock.lastCall![3];
    expect(result.current.request?.exactAmount).toBe("100.00");
    expect(window.sessionStorage.getItem("deposit-token:dr_1")).toBe(TOKEN);
    expect(window.sessionStorage.getItem("deposit-secret:dr_1")).toBe(secret);
  });

  it("gets a token by itself when the amount comes first, and shows a token error", async () => {
    const { result } = renderHook(() => useDepositRequest(true));
    await act(async () => {});
    jest.mocked(startDepositToken).mockResolvedValueOnce(fail("deposits_paused", "Paused."));
    act(() => result.current.setAmountText("100"));
    await act(() => result.current.create("BEP20"));
    expect(result.current.error).toBe("Paused.");
    expect(createDepositRequest).not.toHaveBeenCalled();
  });

  it("submits the TXID: keeps checking, then paid", async () => {
    jest.useFakeTimers();
    window.sessionStorage.setItem("deposit-token:dr_1", TOKEN);
    window.sessionStorage.setItem("deposit-secret:dr_1", SECRET);
    jest.mocked(loadDepositRequest).mockResolvedValueOnce(ok(request()));
    const { result } = renderHook(() => useDepositRequest(true, 60_000, 1000, 10_000));
    await act(async () => {});
    await act(() => result.current.submit({ preventDefault: jest.fn() }));
    expect(result.current.txError).toMatch(/Paste the transaction ID/);
    expect(submitDepositTx).not.toHaveBeenCalled();

    act(() => result.current.setTxText("0xabc"));
    jest
      .mocked(submitDepositTx)
      .mockResolvedValueOnce(ok({ result: "checking" as const, code: null, message: "Waiting for confirmations.", request: request() }))
      .mockResolvedValueOnce(ok({ result: "paid" as const, code: null, message: null, request: request({ status: "paid", paidAt: "2026-12-10T10:05:00Z" }) }));
    let done: Promise<void> = Promise.resolve();
    act(() => {
      done = result.current.submit();
    });
    await act(async () => {});
    expect(result.current.checking).toBe(true);
    expect(result.current.checkMessage).toBe("Waiting for confirmations.");
    await act(async () => {
      jest.advanceTimersByTime(1000);
      await done;
    });
    expect(submitDepositTx).toHaveBeenLastCalledWith("dr_1", TOKEN, "0xabc", SECRET);
    expect(result.current.checking).toBe(false);
    expect(result.current.request?.status).toBe("paid");
    expect(router.refresh).toHaveBeenCalled();
    expect(window.sessionStorage.getItem("deposit-token:dr_1")).toBeNull();
    expect(window.sessionStorage.getItem("deposit-secret:dr_1")).toBeNull();
    jest.useRealTimers();
  });

  it("submits the TXID: shows why it failed, a field error, and stops after waiting too long", async () => {
    jest.useFakeTimers();
    window.sessionStorage.setItem("deposit-token:dr_1", TOKEN);
    jest.mocked(loadDepositRequest).mockResolvedValueOnce(ok(request()));
    const { result } = renderHook(() => useDepositRequest(true, 60_000, 1000, 1500));
    await act(async () => {});
    act(() => result.current.setTxText("0xabc"));

    jest.mocked(submitDepositTx).mockResolvedValueOnce(ok({ result: "failed" as const, code: "amount_mismatch", message: "95 USDT arrived.", request: request({ failCode: "amount_mismatch" }) }));
    await act(() => result.current.submit());
    expect(result.current.failure).toEqual({ code: "amount_mismatch", message: "95 USDT arrived." });
    act(() => result.current.dismissFailure());
    expect(result.current.failure).toBeNull();

    // Same address, amount and time as someone else: the admin checks it, shown calmly
    jest.mocked(submitDepositTx).mockResolvedValueOnce(ok({ result: "review" as const, code: null, message: "The admin checks it.", request: request({ failCode: "needs_review" }) }));
    await act(() => result.current.submit());
    expect(result.current.failure).toEqual({ code: "needs_review", message: "The admin checks it." });
    jest.mocked(submitDepositTx).mockResolvedValueOnce(ok({ result: "review" as const, code: null, message: null, request: request() }));
    await act(() => result.current.submit());
    expect(result.current.failure?.message).toMatch(/admin checks/);
    act(() => result.current.dismissFailure());

    jest.mocked(submitDepositTx).mockResolvedValueOnce(fail("validation_failed", "Bad.", { txHash: "That is too long for a TXID." }));
    await act(() => result.current.submit());
    expect(result.current.txError).toBe("That is too long for a TXID.");

    jest.mocked(submitDepositTx).mockResolvedValueOnce(fail("chain_unavailable", "Try again in a minute."));
    await act(() => result.current.submit());
    expect(result.current.failure?.code).toBe("chain_unavailable");

    jest.mocked(submitDepositTx).mockResolvedValue(ok({ result: "checking" as const, code: null, message: null, request: request() }));
    let done: Promise<void> = Promise.resolve();
    act(() => {
      done = result.current.submit();
    });
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    await act(async () => {
      jest.advanceTimersByTime(1000);
      await done;
    });
    expect(result.current.failure?.code).toBe("still_checking");
    jest.useRealTimers();
  });

  it("can't submit without this tab's token", async () => {
    jest.mocked(loadDepositRequest).mockResolvedValueOnce(ok(request({ network: "BEP20" })));
    const { result } = renderHook(() => useDepositRequest(true));
    await act(async () => {});
    act(() => result.current.setTxText("0xabc"));
    await act(() => result.current.submit());
    expect(result.current.failure?.code).toBe("no_token");
    expect(submitDepositTx).not.toHaveBeenCalled();
  });

  it("asks until it is paid, then refreshes the balance", async () => {
    jest.useFakeTimers();
    jest.mocked(loadDepositRequest).mockResolvedValueOnce(ok(request()));
    const { result } = renderHook(() => useDepositRequest(true, 1000));
    await act(async () => {});
    jest.mocked(loadDepositRequest).mockResolvedValueOnce(fail("network_error", "Offline.")).mockResolvedValueOnce(ok(request({ status: "paid", paidAt: "2026-12-10T10:05:00Z" })));
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(result.current.request?.status).toBe("open");
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(result.current.request?.status).toBe("paid");
    expect(router.refresh).toHaveBeenCalled();
    jest.useRealTimers();
  });

  it("marks it run out when the API no longer has it open", async () => {
    jest.useFakeTimers();
    jest.mocked(loadDepositRequest).mockResolvedValueOnce(ok(request())).mockResolvedValueOnce(ok(null));
    const { result } = renderHook(() => useDepositRequest(true, 1000));
    await act(async () => {});
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(result.current.request?.status).toBe("expired");
    jest.useRealTimers();
  });

  it("starts over, cancelling an open one", async () => {
    jest.mocked(loadDepositRequest).mockResolvedValueOnce(ok(request()));
    const { result } = renderHook(() => useDepositRequest(true));
    await act(async () => {});
    jest.mocked(cancelDepositRequest).mockResolvedValueOnce(fail("network_error", "Offline."));
    await act(() => result.current.startOver());
    expect(result.current.error).toBe("Offline.");
    expect(result.current.request).not.toBeNull();
    await act(() => result.current.startOver());
    expect(cancelDepositRequest).toHaveBeenLastCalledWith("dr_1");
    expect(result.current.request).toBeNull();
    await act(() => result.current.startOver());
    expect(cancelDepositRequest).toHaveBeenCalledTimes(2);
  });
});

describe("useDepositFlow on TRON and BEP-20", () => {
  it("asks for an amount when the API has no address of the investor's own", async () => {
    jest.mocked(loadDepositAddress).mockResolvedValue(fail("deposit_request_required", "Enter the amount first."));
    const { result } = renderHook(() => useDepositFlow([makeDepositOption({ asset: "USDT", network: "TRC20" })]));
    act(() => result.current.pickNetwork("TRC20"));
    let shown: boolean | "amount" | undefined;
    await act(async () => {
      shown = await result.current.showAddress();
    });
    expect(shown).toBe("amount");
    expect(result.current.needsAmount).toBe(true);
    expect(result.current.error).toBeNull();
    act(() => result.current.changeCoin());
    expect(result.current.needsAmount).toBe(false);
  });
});
