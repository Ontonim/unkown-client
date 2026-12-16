"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  addWithdrawalAddress,
  cancelDepositRequest,
  confirmWithdrawal,
  confirmWithdrawalAddress,
  createDepositRequest,
  loadDepositAddress,
  loadDepositRequest,
  loadTransactions,
  loadWalletActivity,
  quoteWithdrawal,
  removeWithdrawalAddress,
  requestWithdrawal,
  startDepositToken,
  submitDepositTx,
} from "@/actions/wallet/wallet";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { parseAmount } from "@/lib/wallet/amount";
import { forgetDepositToken, newDepositSecret, readDepositSecret, readDepositToken, saveDepositToken } from "@/lib/wallet/deposit";
import type { CryptoNetwork, DepositRequest, WalletActivity } from "@/types/wallet";

/** The wallet screens' API calls (docs/backend-docs/05-wallet.md, endpoints 34 to 43). */

export function useTransactions() {
  const { run, pending } = useServerAction(loadTransactions);
  return { load: run, pending };
}

export function useDepositAddress() {
  const { run, pending } = useServerAction(loadDepositAddress);
  return { load: run, pending };
}

export function useWithdrawalQuote() {
  const { run, pending } = useServerAction(quoteWithdrawal);
  return { quote: run, pending };
}

export function useRequestWithdrawal() {
  const { run, pending } = useServerAction(requestWithdrawal);
  return { request: run, pending };
}

export function useConfirmWithdrawal() {
  const { run, pending } = useServerAction(confirmWithdrawal);
  return { confirm: run, pending };
}

export function useAddWithdrawalAddress() {
  const { run, pending } = useServerAction(addWithdrawalAddress);
  return { add: run, pending };
}

export function useConfirmWithdrawalAddress() {
  const { run, pending } = useServerAction(confirmWithdrawalAddress);
  return { confirm: run, pending };
}

export function useRemoveWithdrawalAddress() {
  const { run, pending } = useServerAction(removeWithdrawalAddress);
  return { remove: run, pending };
}

/** Shared with Invest; kept here so wallet code can import it from its own folder. */
export { useIdempotencyKey } from "@/hooks/shared/useIdempotencyKey";

export const DEPOSIT_POLL_MS = 15_000;

/**
 * While the Deposit screen is open, asks for the balance and the latest
 * movements every 15 seconds, so a deposit shows as Pending and then
 * Received without a refresh. Stops when the screen closes, and skips a
 * turn while the tab is in the background. When the balance changes, the
 * server-rendered parts of the screen (the balance in the top bar) are
 * refreshed too.
 */
export function useWalletActivity(enabled: boolean, intervalMs = DEPOSIT_POLL_MS) {
  const router = useRouter();
  const [activity, setActivity] = useState<WalletActivity | null>(null);
  const busy = useRef(false);
  const lastBalance = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;

    async function tick() {
      if (busy.current || (typeof document !== "undefined" && document.visibilityState === "hidden")) return;
      busy.current = true;
      try {
        const res = await loadWalletActivity();
        // A failed check keeps the last good answer: the next one usually works.
        if (stopped || !res.ok) return;
        setActivity(res.data);
        const { availableCents, pendingCents, totalCents } = res.data.summary;
        const balance = `${availableCents}/${pendingCents}/${totalCents}`;
        if (lastBalance.current !== null && lastBalance.current !== balance) router.refresh();
        lastBalance.current = balance;
      } finally {
        busy.current = false;
      }
    }

    void tick();
    const timer = setInterval(() => void tick(), intervalMs);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [enabled, intervalMs, router]);

  return activity;
}

/** How often the Deposit screen asks whether a deposit has arrived (the chain watcher adds it even without Submit). */
export const REQUEST_POLL_MS = 10_000;
/** After Submit, while the chain says "checking": ask again this often, for this long. */
export const SUBMIT_RETRY_MS = 5_000;
export const SUBMIT_CHECK_FOR_MS = 3 * 60_000;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Why the TXID didn't go through, as the API said it. */
export type DepositFailure = { code: string; message: string };

/**
 * A USDT deposit on TRON or BEP-20 (37a to 37e). Picking the network gets a
 * secret token; the amount gets one of our addresses for 10 minutes; the
 * investor sends it, pastes the TXID and presses Submit. Submit shows a
 * "checking" dialog and asks again while the chain is still confirming, then
 * shows it added, or why not. The token is kept in this tab (sessionStorage)
 * so a reload can still Submit. While open, the screen also asks every 10
 * seconds: the chain watcher adds a matching deposit even without Submit.
 */
export function useDepositRequest(enabled: boolean, intervalMs = REQUEST_POLL_MS, retryMs = SUBMIT_RETRY_MS, checkForMs = SUBMIT_CHECK_FOR_MS) {
  const router = useRouter();
  const [request, setRequest] = useState<DepositRequest | null>(null);
  const [token, setToken] = useState<{ network: CryptoNetwork; value: string } | null>(null);
  const [amountText, setAmountText] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [txText, setTxText] = useState("");
  const [txError, setTxError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkMessage, setCheckMessage] = useState("");
  const [failure, setFailure] = useState<DepositFailure | null>(null);
  const alive = useRef(true);
  const { run: runToken, pending: starting } = useServerAction(startDepositToken);
  const { run: runCreate, pending } = useServerAction(createDepositRequest);
  const { run: runLoad } = useServerAction(loadDepositRequest);
  const { run: runSubmit } = useServerAction(submitDepositTx);
  const { run: runCancel, pending: cancelling } = useServerAction(cancelDepositRequest);
  const status = request?.status;

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // The one from before, if any: once when the screen opens.
  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    void runLoad().then((res) => {
      if (stopped) return;
      if (res.ok && res.data && (res.data.status === "open" || res.data.status === "paid")) setRequest(res.data);
      setChecked(true);
    });
    return () => {
      stopped = true;
    };
  }, [enabled, runLoad]);

  // While open: ask until it is paid, or it runs out.
  useEffect(() => {
    if (!enabled || status !== "open") return;
    const id = window.setInterval(async () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      const res = await runLoad();
      if (!res.ok) return;
      if (res.data?.status === "paid") {
        setRequest(res.data);
        router.refresh();
      } else if (!res.data || res.data.status !== "open") {
        setRequest((r) => (r && r.status === "open" ? { ...r, status: "expired" } : r));
      }
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [enabled, status, intervalMs, runLoad, router]);

  /** The network was picked: the secret token for this deposit. */
  async function begin(network: CryptoNetwork): Promise<string | null> {
    setError(null);
    const res = await runToken(network);
    if (!res.ok) {
      setError(res.error.message);
      return null;
    }
    setToken({ network, value: res.data.token });
    return res.data.token;
  }

  async function create(network: CryptoNetwork, e?: { preventDefault: () => void }) {
    e?.preventDefault();
    setFieldError(null);
    setError(null);
    const cents = parseAmount(amountText);
    if (cents === null) {
      setFieldError("Enter an amount, for example 100.00");
      return;
    }
    let value = token?.network === network ? token.value : await begin(network);
    if (!value) return;
    // This browser's own secret: only its hash goes now, the secret itself with Submit
    const secret = newDepositSecret();
    let res = await runCreate(network, cents, value, secret);
    // The page sat open too long: a new token, once
    if (!res.ok && res.error.code === "bad_deposit_token") {
      value = await begin(network);
      if (!value) return;
      res = await runCreate(network, cents, value, secret);
    }
    if (!res.ok) {
      if (res.error.fields?.amount) setFieldError(res.error.fields.amount);
      else setError(res.error.message);
      return;
    }
    saveDepositToken(res.data.id, value, secret);
    setRequest(res.data);
  }

  /** Submit: the TXID, checked on the chain. Keeps asking while the chain is still confirming. */
  async function submit(e?: { preventDefault: () => void }) {
    e?.preventDefault();
    setTxError(null);
    setFailure(null);
    if (!request) return;
    const value = readDepositToken(request.id) ?? (token?.network === request.network ? token.value : null);
    if (!value) {
      setFailure({ code: "no_token", message: "This deposit was started in another tab or has expired here. If you've sent the USDT, it's added by itself once it arrives; if not, start a new deposit." });
      return;
    }
    if (!txText.trim()) {
      setTxError("Paste the transaction ID (TXID) from your wallet or exchange.");
      return;
    }
    setChecking(true);
    setCheckMessage("Checking the blockchain…");
    const started = Date.now();
    try {
      for (;;) {
        const res = await runSubmit(request.id, value, txText, readDepositSecret(request.id));
        if (!alive.current) return;
        if (!res.ok) {
          if (res.error.fields?.txHash) setTxError(res.error.fields.txHash);
          else setFailure({ code: res.error.code, message: res.error.message });
          return;
        }
        setRequest(res.data.request);
        if (res.data.result === "paid") {
          forgetDepositToken(request.id);
          router.refresh();
          return;
        }
        if (res.data.result === "failed") {
          setFailure({ code: res.data.code ?? "failed", message: res.data.message ?? "This transaction didn't match the deposit." });
          return;
        }
        if (res.data.result === "review") {
          setFailure({ code: "needs_review", message: res.data.message ?? "The admin checks this deposit by hand before adding it. Your TXID is saved." });
          return;
        }
        setCheckMessage(res.data.message ?? "Checking the blockchain…");
        if (Date.now() - started >= checkForMs) {
          setFailure({
            code: "still_checking",
            message: "Your transaction isn't confirmed yet. You can leave this page: it's added to your balance by itself once confirmed, and we'll let you know.",
          });
          return;
        }
        await wait(retryMs);
        if (!alive.current) return;
      }
    } finally {
      if (alive.current) setChecking(false);
    }
  }

  /** Another amount: the open one is dropped, so its address and amount are never matched to someone else by mistake. */
  async function startOver() {
    setError(null);
    setFailure(null);
    setTxText("");
    if (request?.status === "open") {
      const res = await runCancel(request.id);
      if (!res.ok) {
        setError(res.error.message);
        return;
      }
    }
    if (request) forgetDepositToken(request.id);
    setRequest(null);
  }

  return {
    request,
    checked,
    amountText,
    setAmountText,
    fieldError,
    error,
    pending: pending || starting,
    cancelling,
    begin,
    create,
    txText,
    setTxText,
    txError,
    checking,
    checkMessage,
    failure,
    dismissFailure: () => setFailure(null),
    submit,
    startOver,
  };
}
