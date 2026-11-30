"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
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
import { useServerAction } from "@/hooks/shared/useServerAction";
import { newUuid } from "@/lib/utils/uuid";
import type { WalletActivity } from "@/types/wallet";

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

/**
 * A fresh Idempotency-Key for one money-moving attempt. The same key is
 * kept while the investor retries that attempt (a timeout, a double tap),
 * and `renew` makes a new one when they start a different attempt.
 */
export function useIdempotencyKey() {
  const [key, setKey] = useState(newUuid);
  return { key, renew: () => setKey(newUuid()) };
}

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
