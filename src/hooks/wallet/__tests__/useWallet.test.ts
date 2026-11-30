/** @jest-environment jsdom */
import * as actions from "@/actions/wallet/wallet";
import {
  useAddWithdrawalAddress,
  useConfirmWithdrawal,
  useConfirmWithdrawalAddress,
  useDepositAddress,
  useIdempotencyKey,
  useRemoveWithdrawalAddress,
  useRequestWithdrawal,
  useTransactions,
  useWalletActivity,
  useWithdrawalQuote,
} from "@/hooks/wallet/useWallet";
import { makeTransaction, makeWalletSummary } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));
jest.mock("@/actions/wallet/wallet", () => ({
  addWithdrawalAddress: jest.fn(),
  confirmWithdrawal: jest.fn(),
  confirmWithdrawalAddress: jest.fn(),
  loadDepositAddress: jest.fn(),
  loadTransactions: jest.fn(),
  loadWalletActivity: jest.fn(),
  quoteWithdrawal: jest.fn(),
  removeWithdrawalAddress: jest.fn(),
  requestWithdrawal: jest.fn(),
}));

const done = { ok: true as const, data: null as never };

describe("wallet hooks", () => {
  it("each hook calls its action", async () => {
    const all = [
      actions.addWithdrawalAddress,
      actions.confirmWithdrawal,
      actions.confirmWithdrawalAddress,
      actions.loadDepositAddress,
      actions.loadTransactions,
      actions.quoteWithdrawal,
      actions.removeWithdrawalAddress,
      actions.requestWithdrawal,
    ];
    for (const fn of all) jest.mocked(fn).mockResolvedValue(done);

    const { result } = renderHook(() => ({
      list: useTransactions(),
      address: useDepositAddress(),
      quote: useWithdrawalQuote(),
      request: useRequestWithdrawal(),
      confirm: useConfirmWithdrawal(),
      add: useAddWithdrawalAddress(),
      confirmAddress: useConfirmWithdrawalAddress(),
      remove: useRemoveWithdrawalAddress(),
    }));

    await act(async () => {
      await result.current.list.load("all", null);
      await result.current.address.load("USDT", "TRC20");
      await result.current.quote.quote(100, "wa_1");
      await result.current.request.request({ amountCents: 100, addressId: "wa_1", quoteId: "q_1" }, "k");
      await result.current.confirm.confirm("wd_1", "123456");
      await result.current.add.add({ label: "A", asset: "USDT", network: "TRC20", address: "T" }, "k");
      await result.current.confirmAddress.confirm("wa_1", "123456");
      await result.current.remove.remove("wa_1");
    });
    for (const fn of all) expect(fn).toHaveBeenCalledTimes(1);
    expect(actions.requestWithdrawal).toHaveBeenCalledWith({ amountCents: 100, addressId: "wa_1", quoteId: "q_1" }, "k");
    expect(result.current.request.pending).toBe(false);
  });
});

describe("useIdempotencyKey", () => {
  it("keeps one key per attempt and makes a new one on renew", () => {
    const { result } = renderHook(() => useIdempotencyKey());
    const first = result.current.key;
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(result.current.key).toBe(first);
    act(() => result.current.renew());
    expect(result.current.key).not.toBe(first);
  });
});

describe("useWalletActivity", () => {
  const activity = { summary: makeWalletSummary(), latest: [makeTransaction()] };

  beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(actions.loadWalletActivity).mockReset().mockResolvedValue({ ok: true, data: activity });
  });
  afterEach(() => jest.useRealTimers());

  it("checks at once, then every interval, and stops when the screen closes", async () => {
    const { result, unmount } = renderHook(() => useWalletActivity(true, 15_000));
    await act(async () => {});
    expect(actions.loadWalletActivity).toHaveBeenCalledTimes(1);
    expect(result.current).toEqual(activity);

    await act(async () => {
      jest.advanceTimersByTime(15_000);
    });
    expect(actions.loadWalletActivity).toHaveBeenCalledTimes(2);

    unmount();
    jest.advanceTimersByTime(60_000);
    expect(actions.loadWalletActivity).toHaveBeenCalledTimes(2);
  });

  it("refreshes the server-rendered balance when the balance changes, not before", async () => {
    router.refresh.mockClear();
    const { unmount } = renderHook(() => useWalletActivity(true, 1_000));
    await act(async () => {});
    await act(async () => {
      jest.advanceTimersByTime(1_000);
    });
    expect(router.refresh).not.toHaveBeenCalled();

    jest.mocked(actions.loadWalletActivity).mockResolvedValue({
      ok: true,
      data: { ...activity, summary: makeWalletSummary({ availableCents: 100_000 }) },
    });
    await act(async () => {
      jest.advanceTimersByTime(1_000);
    });
    expect(router.refresh).toHaveBeenCalledTimes(1);
    unmount();
  });

  it("keeps the last good answer when a check fails", async () => {
    const { result, unmount } = renderHook(() => useWalletActivity(true, 1_000));
    await act(async () => {});
    jest.mocked(actions.loadWalletActivity).mockResolvedValue({ ok: false, error: { code: "network_error", message: "x" } });
    await act(async () => {
      jest.advanceTimersByTime(1_000);
    });
    expect(result.current).toEqual(activity);
    unmount();
  });

  it("skips a turn while the tab is hidden, and does nothing when off", async () => {
    const hidden = jest.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    const { unmount } = renderHook(() => useWalletActivity(true, 1_000));
    await act(async () => {});
    expect(actions.loadWalletActivity).not.toHaveBeenCalled();
    hidden.mockRestore();
    unmount();

    const off = renderHook(() => useWalletActivity(false));
    await act(async () => {});
    expect(actions.loadWalletActivity).not.toHaveBeenCalled();
    off.unmount();
  });
});
