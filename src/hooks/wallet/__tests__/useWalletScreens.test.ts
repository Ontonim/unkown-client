/** @jest-environment jsdom */
import * as actions from "@/actions/wallet/wallet";
import {
  SMS_CODE_LENGTH,
  useAddressList,
  useDepositFlow,
  useHistory,
  useNewAddressForm,
  useSmsCode,
  useWithdrawFlow,
} from "@/hooks/wallet/useWalletScreens";
import {
  makeDepositOption,
  makeTransaction,
  makeWalletSummary,
  makeWithdrawalAddress,
  makeWithdrawalQuote,
} from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

const router = { push: jest.fn(), replace: jest.fn(), refresh: jest.fn() };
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

const TRON = "TXYZ1234abcd5678efgh9112ijkm3456mn";
const submitEvent = () => ({ preventDefault: jest.fn() }) as never;
const fail = (code: string, message: string, extra: Record<string, unknown> = {}) => ({ ok: false as const, error: { code, message, ...extra } });

beforeEach(() => jest.clearAllMocks());

describe("useHistory", () => {
  it("loads more, opens a transaction, and changes the filter in the URL", async () => {
    const { result } = renderHook(() => useHistory("all", { data: [makeTransaction({ id: "a" })], nextCursor: "c2" }));
    jest.mocked(actions.loadTransactions).mockResolvedValueOnce(fail("network_error", "Offline."));
    await act(() => result.current.more());
    expect(result.current.error).toBe("Offline.");

    jest.mocked(actions.loadTransactions).mockResolvedValueOnce({ ok: true, data: { data: [makeTransaction({ id: "b" })], nextCursor: null } });
    await act(() => result.current.more());
    expect(actions.loadTransactions).toHaveBeenLastCalledWith("all", "c2");
    expect(result.current.items.map((t) => t.id)).toEqual(["a", "b"]);
    expect(result.current).toMatchObject({ cursor: null, error: null });
    await act(() => result.current.more());
    expect(actions.loadTransactions).toHaveBeenCalledTimes(2);

    act(() => result.current.openTransaction(result.current.items[1]));
    expect(result.current.open?.id).toBe("b");
    act(() => result.current.close());
    expect(result.current.open).toBeNull();

    act(() => result.current.showFilter("deposit"));
    expect(router.replace).toHaveBeenLastCalledWith("/app/wallet/history?type=deposit", { scroll: false });
    act(() => result.current.showFilter("all"));
    expect(router.replace).toHaveBeenLastCalledWith("/app/wallet/history", { scroll: false });
  });
});

describe("useDepositFlow", () => {
  const options = [
    makeDepositOption({ asset: "USDT", network: "TRC20" }),
    makeDepositOption({ asset: "USDC", network: "ERC20", depositsOpen: false }),
    makeDepositOption({ asset: "USDC", network: "BEP20" }),
  ];
  const address = { asset: "USDT" as const, network: "TRC20" as const, address: TRON, memo: null, minDepositCents: 1000, confirmationsRequired: null };

  it("starts on the first open coin, leaves the network to the investor, and asks again after a coin change", async () => {
    const { result } = renderHook(() => useDepositFlow(options));
    expect(result.current).toMatchObject({ paused: false, asset: "USDT", network: null });
    let shown: boolean | "amount" | undefined;
    await act(async () => {
      shown = await result.current.showAddress();
    });
    expect(shown).toBe(false);
    expect(actions.loadDepositAddress).not.toHaveBeenCalled();

    act(() => result.current.pickNetwork("TRC20"));
    act(() => result.current.pickAsset("USDC"));
    expect(result.current).toMatchObject({ asset: "USDC", network: null });
    act(() => result.current.pickNetwork("ERC20"));
    expect(result.current.option?.depositsOpen).toBe(false);
  });

  it("starts on a pair picked before (from the URL)", () => {
    const { result } = renderHook(() => useDepositFlow(options, { asset: "USDC", network: "BEP20" }));
    expect(result.current).toMatchObject({ asset: "USDC", network: "BEP20" });
  });

  it("shows the address, remembers when, and goes back to change coin", async () => {
    const { result } = renderHook(() => useDepositFlow(options, { asset: "USDT", network: "TRC20" }));
    jest.mocked(actions.loadDepositAddress).mockResolvedValueOnce(fail("server_error", "Try again."));
    await act(() => result.current.showAddress());
    expect(result.current.error).toBe("Try again.");

    jest.mocked(actions.loadDepositAddress).mockResolvedValueOnce({ ok: true, data: address });
    await act(() => result.current.showAddress());
    expect(actions.loadDepositAddress).toHaveBeenLastCalledWith("USDT", "TRC20");
    expect(result.current.address).toEqual(address);
    expect(Date.parse(result.current.shownAt!)).not.toBeNaN();

    act(() => result.current.changeCoin());
    expect(result.current).toMatchObject({ address: null, shownAt: null });
  });

  it("is paused when nothing is open", async () => {
    const { result } = renderHook(() => useDepositFlow([makeDepositOption({ depositsOpen: false })]));
    expect(result.current).toMatchObject({ paused: true, asset: null });
    await act(() => result.current.showAddress());
    expect(actions.loadDepositAddress).not.toHaveBeenCalled();
    act(() => result.current.pickAsset("USDT"));
    expect(result.current.network).toBeNull();
  });
});

describe("useWithdrawFlow", () => {
  const summary = makeWalletSummary({ availableCents: 65_000 });
  const ready = makeWithdrawalAddress({ id: "wa_1" });
  const cooling = makeWithdrawalAddress({ id: "wa_2", status: "cooling_off" });
  const options = [makeDepositOption({ minWithdrawalCents: 2_000 })];
  const future = new Date(Date.now() + 600_000).toISOString();
  const quote = makeWithdrawalQuote({ amountCents: 50_000, expiresAt: future });

  const mount = (addresses = [cooling, ready]) => renderHook(() => useWithdrawFlow(summary, addresses, options));

  it("picks the first ready address and checks the amount before quoting", async () => {
    const { result } = mount();
    expect(result.current).toMatchObject({ addressId: "wa_1", minCents: 2_000 });

    await act(() => result.current.review(submitEvent()));
    expect(result.current.fields.amount).toMatch(/Enter an amount/);

    act(() => result.current.setAmountText("$1,000.00abc"));
    expect(result.current.amountText).toBe("1,000.00");
    await act(() => result.current.review(submitEvent()));
    expect(result.current.fields.amount).toBe("You can withdraw $650.00 now");

    act(() => result.current.pickAddress("wa_2"));
    act(() => result.current.withdrawAll());
    expect(result.current.amountText).toBe("650.00");
    await act(() => result.current.review(submitEvent()));
    expect(result.current.fields.addressId).toBeDefined();
    expect(actions.quoteWithdrawal).not.toHaveBeenCalled();
  });

  it("quotes, requests with a key, confirms the code, and is done", async () => {
    const { result } = mount();
    act(() => result.current.setAmountText("500"));
    jest.mocked(actions.quoteWithdrawal).mockResolvedValueOnce({ ok: true, data: quote });
    await act(() => result.current.review(submitEvent()));
    expect(actions.quoteWithdrawal).toHaveBeenCalledWith(50_000, "wa_1");
    expect(result.current.stage).toEqual({ name: "review", quote });

    jest.mocked(actions.requestWithdrawal).mockResolvedValueOnce(fail("insufficient_funds", "Too much."));
    await act(() => result.current.withdraw(quote));
    expect(result.current.error).toBe("Too much.");

    jest.mocked(actions.requestWithdrawal).mockResolvedValueOnce({ ok: true, data: { id: "wd_1" } });
    await act(() => result.current.withdraw(quote));
    const [input, key] = jest.mocked(actions.requestWithdrawal).mock.calls[1];
    expect(input).toEqual({ amountCents: 50_000, addressId: "wa_1", quoteId: "q_1" });
    expect(key).toMatch(/^[0-9a-f-]{36}$/);
    expect(result.current.stage).toMatchObject({ name: "code", withdrawalId: "wd_1" });

    act(() => result.current.backToReview(quote));
    expect(result.current.stage.name).toBe("review");

    jest.mocked(actions.confirmWithdrawal).mockResolvedValueOnce(fail("invalid_otp", "Wrong code.", { attemptsLeft: 1 }));
    await act(() => result.current.submitCode("123456", "wd_1"));
    expect(result.current.error).toBe("Wrong code. 1 try left.");
    jest.mocked(actions.confirmWithdrawal).mockResolvedValueOnce(fail("invalid_otp", "Wrong code.", { attemptsLeft: 2 }));
    await act(() => result.current.submitCode("123456", "wd_1"));
    expect(result.current.error).toBe("Wrong code. 2 tries left.");
    jest.mocked(actions.confirmWithdrawal).mockResolvedValueOnce(fail("otp_expired", "Expired."));
    await act(() => result.current.submitCode("123456", "wd_1"));
    expect(result.current.error).toBe("Expired.");

    const tx = makeTransaction({ id: "wd_1", type: "withdrawal" });
    jest.mocked(actions.confirmWithdrawal).mockResolvedValueOnce({ ok: true, data: tx });
    await act(() => result.current.submitCode("123456", "wd_1"));
    expect(result.current.stage).toEqual({ name: "done", tx });
    expect(router.refresh).toHaveBeenCalled();
  });

  it("gets a new quote when the old one ran out", async () => {
    const { result } = mount();
    const old = makeWithdrawalQuote({ amountCents: 50_000, expiresAt: "2000-01-01T00:00:00Z" });
    jest.mocked(actions.quoteWithdrawal).mockResolvedValue({ ok: true, data: quote });
    await act(() => result.current.withdraw(old));
    expect(actions.requestWithdrawal).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({ stage: { name: "review", quote }, error: "The fees changed. Check the new amount." });

    jest.mocked(actions.requestWithdrawal).mockResolvedValueOnce(fail("quote_expired", "The fees changed."));
    await act(() => result.current.withdraw(quote));
    expect(actions.quoteWithdrawal).toHaveBeenCalledTimes(2);
    expect(result.current.error).toBe("The fees changed.");

    act(() => result.current.backToAmount());
    expect(result.current.stage.name).toBe("amount");
  });

  it("puts a quote's amount problem on the field, and other problems above the form", async () => {
    const { result } = mount();
    act(() => result.current.setAmountText("500"));
    jest.mocked(actions.quoteWithdrawal).mockResolvedValueOnce(fail("below_minimum", "Too small.", { fields: { amount: "The smallest withdrawal is $20.00" } }));
    await act(() => result.current.review(submitEvent()));
    expect(result.current).toMatchObject({ fields: { amount: "The smallest withdrawal is $20.00" }, error: null });
    jest.mocked(actions.quoteWithdrawal).mockResolvedValueOnce(fail("server_error", "Try again."));
    await act(() => result.current.review(submitEvent()));
    expect(result.current).toMatchObject({ fields: {}, error: "Try again." });
  });

  it("has no address to pick when none is ready", () => {
    const { result } = mount([cooling]);
    expect(result.current).toMatchObject({ addressId: "", minCents: 0 });
  });
});

describe("useSmsCode", () => {
  it("sends a full code at once, and asks for all digits on submit", () => {
    const onSubmit = jest.fn();
    const { result } = renderHook(() => useSmsCode(onSubmit, false));
    act(() => result.current.submit(submitEvent()));
    expect(result.current.missing).toBe(true);
    act(() => result.current.change("123"));
    expect(result.current.missing).toBe(false);
    expect(onSubmit).not.toHaveBeenCalled();
    act(() => result.current.change("123456"));
    expect(onSubmit).toHaveBeenCalledWith("123456");
    act(() => result.current.submit());
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(SMS_CODE_LENGTH).toBe(6);
  });

  it("clears the boxes and focuses the first one after a wrong code", () => {
    const box = document.createElement("input");
    box.id = "code-box";
    document.body.appendChild(box);
    let error: string | null = null;
    const { result, rerender } = renderHook(() => useSmsCode(jest.fn(), false, error, "code-box"));
    act(() => result.current.change("123"));
    expect(result.current.code).toBe("123");
    error = "Wrong code.";
    rerender();
    expect(result.current.code).toBe("");
    expect(document.activeElement).toBe(box);
    act(() => result.current.change("4"));
    rerender();
    expect(result.current.code).toBe("4");
    error = null;
    rerender();
    expect(result.current.code).toBe("4");
    box.remove();
  });

  it("doesn't send twice while busy", () => {
    const onSubmit = jest.fn();
    const { result } = renderHook(() => useSmsCode(onSubmit, true));
    act(() => result.current.change("123456"));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("useAddressList", () => {
  it("asks before removing, removes, and keeps the address when it fails", async () => {
    const a = makeWithdrawalAddress({ id: "wa_1" });
    const b = makeWithdrawalAddress({ id: "wa_2" });
    const { result } = renderHook(() => useAddressList([a, b]));
    await act(() => result.current.confirmRemove());
    expect(actions.removeWithdrawalAddress).not.toHaveBeenCalled();

    act(() => result.current.askRemove(a));
    jest.mocked(actions.removeWithdrawalAddress).mockResolvedValueOnce(fail("server_error", "Try again."));
    await act(() => result.current.confirmRemove());
    expect(result.current).toMatchObject({ error: "Try again.", removing: a });

    jest.mocked(actions.removeWithdrawalAddress).mockResolvedValueOnce({ ok: true, data: { id: "wa_1" } });
    await act(() => result.current.confirmRemove());
    expect(result.current.addresses).toEqual([b]);
    expect(result.current).toMatchObject({ removing: null, error: null });

    act(() => result.current.askRemove(b));
    act(() => result.current.cancelRemove());
    expect(result.current.removing).toBeNull();
  });
});

describe("useNewAddressForm", () => {
  const options = [
    makeDepositOption({ asset: "USDT", network: "TRC20" }),
    makeDepositOption({ asset: "USDT", network: "ERC20", withdrawalsOpen: false }),
    makeDepositOption({ asset: "USDC", network: "BEP20" }),
  ];

  it("offers only open pairs and keeps the network when the coin still has it", () => {
    const { result } = renderHook(() => useNewAddressForm(options));
    expect(result.current.open).toHaveLength(2);
    expect(result.current).toMatchObject({ asset: "USDT", network: "TRC20" });
    act(() => result.current.pickAsset("USDC"));
    expect(result.current.network).toBe("BEP20");
    act(() => result.current.pickAsset("USDC"));
    expect(result.current.network).toBe("BEP20");
    expect(result.current.networks.map((o) => o.network)).toEqual(["BEP20"]);
    act(() => result.current.pickNetwork("TRC20"));
    act(() => result.current.pickAsset("USDT"));
    expect(result.current.network).toBe("TRC20");
  });

  it("checks the address once something is typed", () => {
    const { result } = renderHook(() => useNewAddressForm(options));
    act(() => result.current.setAddress(" 0xabc "));
    expect(result.current.address).toBe("0xabc");
    expect(result.current.liveProblem).toBeNull();
    act(() => result.current.touch());
    expect(result.current.liveProblem).toMatch(/Tron/);
  });

  it("checks the form, sends it with a key, confirms the code and saves", async () => {
    const { result } = renderHook(() => useNewAddressForm(options));
    await act(() => result.current.submit(submitEvent()));
    expect(result.current.fields).toMatchObject({ label: expect.any(String), address: expect.any(String) });
    expect(actions.addWithdrawalAddress).not.toHaveBeenCalled();

    act(() => {
      result.current.setLabel("My Trust Wallet");
      result.current.setAddress(TRON);
    });
    expect(result.current.fields.address).toBeUndefined();

    jest.mocked(actions.addWithdrawalAddress).mockResolvedValueOnce(fail("invalid_address", "Bad.", { fields: { address: "Bad address." } }));
    await act(() => result.current.submit(submitEvent()));
    expect(result.current).toMatchObject({ fields: { address: "Bad address." }, error: null });

    jest.mocked(actions.addWithdrawalAddress).mockResolvedValueOnce(fail("duplicate_address", "Already saved."));
    await act(() => result.current.submit(submitEvent()));
    expect(result.current.error).toBe("Already saved.");

    jest.mocked(actions.addWithdrawalAddress).mockResolvedValueOnce({ ok: true, data: { id: "wa_9" } });
    await act(() => result.current.submit(submitEvent()));
    const [input, key] = jest.mocked(actions.addWithdrawalAddress).mock.calls[2];
    expect(input).toEqual({ label: "My Trust Wallet", asset: "USDT", network: "TRC20", address: TRON });
    expect(key).toMatch(/^[0-9a-f-]{36}$/);
    expect(result.current.pendingId).toBe("wa_9");

    jest.mocked(actions.confirmWithdrawalAddress).mockResolvedValueOnce(fail("invalid_otp", "Wrong code.", { attemptsLeft: 2 }));
    await act(() => result.current.submitCode("123456"));
    expect(result.current.error).toBe("Wrong code. 2 tries left.");

    const saved = makeWithdrawalAddress({ id: "wa_9", status: "cooling_off" });
    jest.mocked(actions.confirmWithdrawalAddress).mockResolvedValueOnce({ ok: true, data: saved });
    await act(() => result.current.submitCode("123456"));
    expect(actions.confirmWithdrawalAddress).toHaveBeenLastCalledWith("wa_9", "123456");
    expect(result.current.saved).toEqual(saved);
  });

  it("goes back to the details with a new key", async () => {
    const { result } = renderHook(() => useNewAddressForm(options));
    act(() => {
      result.current.setLabel("A");
      result.current.setAddress(TRON);
    });
    jest.mocked(actions.addWithdrawalAddress).mockResolvedValue({ ok: true, data: { id: "wa_9" } });
    await act(() => result.current.submit(submitEvent()));
    act(() => result.current.backToDetails());
    expect(result.current.pendingId).toBeNull();
    await act(() => result.current.submitCode("123456"));
    expect(actions.confirmWithdrawalAddress).not.toHaveBeenCalled();
    await act(() => result.current.submit(submitEvent()));
    const keys = jest.mocked(actions.addWithdrawalAddress).mock.calls.map((c) => c[1]);
    expect(keys[0]).not.toBe(keys[1]);
  });

  it("has nothing to offer when every network is paused", () => {
    const { result } = renderHook(() => useNewAddressForm([makeDepositOption({ withdrawalsOpen: false })]));
    expect(result.current).toMatchObject({ open: [], asset: null, network: null, networks: [] });
  });
});
