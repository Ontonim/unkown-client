"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  useAddWithdrawalAddress,
  useConfirmWithdrawal,
  useConfirmWithdrawalAddress,
  useDepositAddress,
  useIdempotencyKey,
  useRemoveWithdrawalAddress,
  useRequestWithdrawal,
  useTransactions,
  useWithdrawalQuote,
} from "@/hooks/wallet/useWallet";
import { formatCents } from "@/lib/utils/format";
import { centsToInput, checkWithdrawAmount, parseAmount } from "@/lib/wallet/amount";
import { checkAddress, checkNewAddress } from "@/lib/wallet/crypto";
import { depositStart } from "@/lib/wallet/deposit";
import { addressUse, quoteExpired } from "@/lib/wallet/withdraw";
import type { Page } from "@/types/browse";
import type {
  CryptoAsset,
  CryptoNetwork,
  DepositAddress,
  DepositOption,
  TransactionFilter,
  WalletSummary,
  WalletTransaction,
  WithdrawalAddress,
  WithdrawalQuote,
} from "@/types/wallet";

/**
 * State for the wallet screens (flows F6, F9 and F10 in
 * docs/investor-app-plan.md). The components in src/components/wallet only
 * render what these return.
 */

/** "That code isn't right. 2 tries left." */
const withTries = (message: string, attemptsLeft: number | undefined) =>
  attemptsLeft !== undefined ? `${message} ${attemptsLeft} ${attemptsLeft === 1 ? "try" : "tries"} left.` : message;

/* ----------------------------------------------------------------------------
 * History
 * ------------------------------------------------------------------------- */

/** History: the list with Show more, the filter (kept in the URL) and the transaction open in the sheet. */
export function useHistory(filter: TransactionFilter, initial: Page<WalletTransaction>) {
  const router = useRouter();
  const { load, pending } = useTransactions();
  const [items, setItems] = useState(initial.data);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<WalletTransaction | null>(null);

  async function more() {
    if (!cursor) return;
    const res = await load(filter, cursor);
    if (!res.ok) return setError(res.error.message);
    setError(null);
    setItems((prev) => [...prev, ...res.data.data]);
    setCursor(res.data.nextCursor);
  }

  const showFilter = (next: TransactionFilter) =>
    router.replace(next === "all" ? "/app/wallet/history" : `/app/wallet/history?type=${next}`, { scroll: false });

  return { items, cursor, error, pending, more, showFilter, open, openTransaction: setOpen, close: () => setOpen(null) };
}

/* ----------------------------------------------------------------------------
 * Deposit
 * ------------------------------------------------------------------------- */

/**
 * Deposit: the coin and network picked (starting on the first open pair),
 * then the investor's own address and when it was first shown, which the
 * screen uses to tell new deposits from old ones.
 */
export function useDepositFlow(options: DepositOption[], picked: { asset?: CryptoAsset; network?: CryptoNetwork } = {}) {
  const start = depositStart(options, picked);
  const [asset, setAsset] = useState<CryptoAsset | null>(start?.asset ?? null);
  const [network, setNetwork] = useState<CryptoNetwork | null>(start?.network ?? null);
  const [address, setAddress] = useState<DepositAddress | null>(null);
  const [shownAt, setShownAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // TRON and BEP-20 deposits have no address of the investor's own: an amount first (useDepositRequest)
  const [needsAmount, setNeedsAmount] = useState(false);
  const { load, pending } = useDepositAddress();

  const option = options.find((o) => o.asset === asset && o.network === network);

  // A new coin means choosing its network again: the one picked before may be the wrong one now.
  function pickAsset(next: CryptoAsset) {
    setAsset(next);
    setNetwork(null);
  }

  /** Fetches the address; true when it is ready to show, "amount" when this network asks for the amount first. */
  async function showAddress(): Promise<boolean | "amount"> {
    if (!asset || !network) return false;
    setError(null);
    const res = await load(asset, network);
    if (!res.ok && res.error.code === "deposit_request_required") {
      setNeedsAmount(true);
      return "amount";
    }
    if (!res.ok) {
      setError(res.error.message);
      return false;
    }
    setAddress(res.data);
    setShownAt(new Date().toISOString());
    return true;
  }

  function changeCoin() {
    setAddress(null);
    setShownAt(null);
    setNeedsAmount(false);
  }

  return { paused: !start, asset, network, option, address, shownAt, error, pending, needsAmount, pickAsset, pickNetwork: setNetwork, showAddress, changeCoin };
}

/* ----------------------------------------------------------------------------
 * Withdraw
 * ------------------------------------------------------------------------- */

export type WithdrawStage =
  | { name: "amount" }
  | { name: "review"; quote: WithdrawalQuote }
  | { name: "code"; quote: WithdrawalQuote; withdrawalId: string }
  | { name: "done"; tx: WalletTransaction };

/**
 * Withdraw: where to and how much, a quote with every fee, the SMS code, and
 * done. A run-out quote is replaced before sending, and each new quote is a
 * new attempt with its own Idempotency-Key.
 */
export function useWithdrawFlow(summary: WalletSummary, addresses: WithdrawalAddress[], options: DepositOption[]) {
  const router = useRouter();
  const money = (cents: number) => formatCents(cents, summary.currency);
  const firstUsable = addresses.find((a) => addressUse(a, options).usable);
  const [addressId, setAddressId] = useState(firstUsable?.id ?? "");
  const [amountText, setAmountText] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<WithdrawStage>({ name: "amount" });
  const { quote: getQuote, pending: quoting } = useWithdrawalQuote();
  const { request, pending: requesting } = useRequestWithdrawal();
  const { confirm, pending: confirming } = useConfirmWithdrawal();
  const idempotency = useIdempotencyKey();

  const address = addresses.find((a) => a.id === addressId);
  const use = address ? addressUse(address, options) : null;
  const minCents = use?.usable ? use.minCents : 0;

  async function fetchQuote(amountCents: number, id: string, notice: string | null) {
    const res = await getQuote(amountCents, id);
    if (!res.ok) {
      setStage({ name: "amount" });
      setFields(res.error.fields?.amount ? { amount: res.error.fields.amount } : {});
      return setError(res.error.fields?.amount ? null : res.error.message);
    }
    idempotency.renew();
    setError(notice);
    setStage({ name: "review", quote: res.data });
  }

  async function review(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const cents = parseAmount(amountText);
    const problems: Record<string, string> = {};
    if (!address || !use?.usable) problems.addressId = "Choose an address that is ready.";
    const amountProblem = checkWithdrawAmount(cents, { availableCents: summary.availableCents, minCents, format: money });
    if (amountProblem) problems.amount = amountProblem;
    setFields(problems);
    if (Object.keys(problems).length || cents === null || !address) return;
    await fetchQuote(cents, address.id, null);
  }

  async function withdraw(quote: WithdrawalQuote) {
    if (quoteExpired(quote)) return fetchQuote(quote.amountCents, addressId, "The fees changed. Check the new amount.");
    setError(null);
    const res = await request({ amountCents: quote.amountCents, addressId, quoteId: quote.quoteId }, idempotency.key);
    if (res.ok) return setStage({ name: "code", quote, withdrawalId: res.data.id });
    if (res.error.code === "quote_expired") return fetchQuote(quote.amountCents, addressId, res.error.message);
    setError(res.error.message);
  }

  async function submitCode(code: string, withdrawalId: string) {
    setError(null);
    const res = await confirm(withdrawalId, code);
    if (res.ok) {
      setStage({ name: "done", tx: res.data });
      // The money left Available: the balance in the top bar is rendered on the server.
      return router.refresh();
    }
    setError(withTries(res.error.message, res.error.attemptsLeft));
  }

  return {
    stage,
    address,
    addressId,
    pickAddress: setAddressId,
    amountText,
    setAmountText: (text: string) => setAmountText(text.replace(/[^\d.,]/g, "")),
    withdrawAll: () => setAmountText(centsToInput(summary.availableCents)),
    minCents,
    fields,
    error,
    quoting,
    requesting,
    confirming,
    review,
    withdraw,
    submitCode,
    backToAmount: () => setStage({ name: "amount" }),
    backToReview: (quote: WithdrawalQuote) => {
      setError(null);
      setStage({ name: "review", quote });
    },
  };
}

/* ----------------------------------------------------------------------------
 * SMS code (shared with sign-in and Security: hooks/shared/useSmsCode)
 * ------------------------------------------------------------------------- */

export { SMS_CODE_LENGTH, useSmsCode } from "@/hooks/shared/useSmsCode";

/* ----------------------------------------------------------------------------
 * Withdrawal addresses
 * ------------------------------------------------------------------------- */

/** Saved addresses, and the one waiting for "Remove" to be confirmed. */
export function useAddressList(initial: WithdrawalAddress[]) {
  const [addresses, setAddresses] = useState(initial);
  const [removing, setRemoving] = useState<WithdrawalAddress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { remove, pending } = useRemoveWithdrawalAddress();

  async function confirmRemove() {
    if (!removing) return;
    const res = await remove(removing.id);
    if (!res.ok) return setError(res.error.message);
    setAddresses((list) => list.filter((a) => a.id !== removing.id));
    setRemoving(null);
    setError(null);
  }

  return {
    addresses,
    removing,
    error,
    pending,
    askRemove: (address: WithdrawalAddress) => {
      setError(null);
      setRemoving(address);
    },
    cancelRemove: () => setRemoving(null),
    confirmRemove,
  };
}

/**
 * Add a withdrawal address: name, coin, network and address (checked as it
 * is typed or pasted), then the SMS code, then saved. Only pairs open for
 * withdrawals can be chosen.
 */
export function useNewAddressForm(options: DepositOption[]) {
  const open = options.filter((o) => o.withdrawalsOpen);
  const [label, setLabel] = useState("");
  const [asset, setAsset] = useState<CryptoAsset | null>(open[0]?.asset ?? null);
  const [network, setNetwork] = useState<CryptoNetwork | null>(open[0]?.network ?? null);
  const [address, setAddressText] = useState("");
  const [touched, setTouched] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [saved, setSaved] = useState<WithdrawalAddress | null>(null);
  const { add, pending: adding } = useAddWithdrawalAddress();
  const { confirm, pending: confirming } = useConfirmWithdrawalAddress();
  const idempotency = useIdempotencyKey();

  const networks = asset ? open.filter((o) => o.asset === asset) : [];
  // Checked as it is typed, once the investor has typed or pasted something.
  const liveProblem = network && touched && address.trim() ? checkAddress(network, address) : null;

  function pickAsset(next: CryptoAsset) {
    setAsset(next);
    const keep = open.some((o) => o.asset === next && o.network === network);
    if (!keep) setNetwork(open.find((o) => o.asset === next)?.network ?? null);
  }

  function setAddress(text: string) {
    setAddressText(text.trim());
    setFields((prev) => {
      const next = { ...prev };
      delete next.address;
      return next;
    });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const problems = checkNewAddress({ label, asset: asset ?? undefined, network: network ?? undefined, address });
    setFields(problems);
    setTouched(true);
    if (Object.keys(problems).length || !asset || !network) return;

    const res = await add({ label, asset, network, address }, idempotency.key);
    if (res.ok) return setPendingId(res.data.id);
    setFields(res.error.fields ?? {});
    setError(res.error.fields ? null : res.error.message);
  }

  async function submitCode(code: string) {
    if (!pendingId) return;
    setError(null);
    const res = await confirm(pendingId, code);
    if (res.ok) return setSaved(res.data);
    setError(withTries(res.error.message, res.error.attemptsLeft));
  }

  function backToDetails() {
    setError(null);
    setPendingId(null);
    // Changing the details is a new attempt.
    idempotency.renew();
  }

  return {
    open,
    label,
    setLabel,
    asset,
    pickAsset,
    network,
    pickNetwork: setNetwork,
    networks,
    address,
    setAddress,
    touch: () => setTouched(true),
    liveProblem,
    fields,
    error,
    adding,
    confirming,
    pendingId,
    saved,
    submit,
    submitCode,
    backToDetails,
  };
}
