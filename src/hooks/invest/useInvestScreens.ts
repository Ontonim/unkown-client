"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useCancelInvestment, useEstimate, useStartInvestment } from "@/hooks/invest/useInvest";
import { useCountdown } from "@/hooks/shared/useCountdown";
import { useIdempotencyKey } from "@/hooks/shared/useIdempotencyKey";
import { identityPathFor } from "@/lib/account/account";
import {
  checkInvestAmount,
  draftKey,
  firstPlan,
  lockFor,
  LOW_RISK_LOCKS,
  parseDraft,
  shortfallCents,
} from "@/lib/invest/invest";
import { formatCents } from "@/lib/utils/format";
import { centsToInput, parseAmount } from "@/lib/wallet/amount";
import { depositHref } from "@/lib/wallet/deposit";
import type { ProductDetail } from "@/types/browse";
import type { InvestEstimate, Investment, Plan } from "@/types/investment";
import type { WalletSummary } from "@/types/wallet";

/**
 * State for the invest screens (flows F4, F5 and F7 in
 * docs/investor-app-plan.md). The components in src/components/invest only
 * render what these return.
 */

/** How long typing must pause before the estimate is asked for again. */
export const ESTIMATE_DELAY_MS = 400;

/** Errors where nobody knows whether the investment went through: the retry reuses the same key. */
export const UNSURE = new Set(["network_error", "timeout", "server_error", "unexpected_response", "contract_mismatch"]);

/** The id of the risk checkbox on the review, focused when it wasn't ticked. */
export const RISK_BOX_ID = "invest-risk";

export const UNSURE_MESSAGE = "We couldn't confirm your investment. Try again: if it already went through, you'll see it here, and it won't be invested twice.";

export type InvestStage =
  | { name: "form" }
  | { name: "review"; estimate: InvestEstimate }
  | { name: "done"; investment: Investment }
  | { name: "closed"; message: string };

function readDraftRaw(slug: string): string | null {
  try {
    return window.sessionStorage.getItem(draftKey(slug));
  } catch {
    return null;
  }
}

// The draft never changes while this page is open, so there is nothing to subscribe to.
const noSubscribe = () => () => {};

function writeDraft(slug: string, value: string | null) {
  try {
    if (value === null) window.sessionStorage.removeItem(draftKey(slug));
    else window.sessionStorage.setItem(draftKey(slug), value);
  } catch {
    // Storage can be blocked (private browsing); the amount is then typed again.
  }
}

/**
 * Invest: plan, lock and amount with a live estimate, then a review with the
 * return time, fees and the risk box, then done. When the wallet is short, the
 * main button goes to Deposit with the difference, and the plan and amount are
 * kept for when the investor comes back.
 */
export function useInvestFlow(product: ProductDetail, summary: WalletSummary) {
  const router = useRouter();
  const money = (cents: number) => formatCents(cents, summary.currency);
  const [plan, setPlan] = useState<Plan | null>(firstPlan(product.plans));
  const [lowRiskLock, setLowRiskLock] = useState<number>(LOW_RISK_LOCKS[0]);
  const [amountText, setAmountTextRaw] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [stage, setStage] = useState<InvestStage>({ name: "form" });
  const [autoRenew, setAutoRenew] = useState(false);
  const [acceptedRisk, setAcceptedRisk] = useState(false);
  const [preview, setPreview] = useState<InvestEstimate | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const { estimate, pending: estimating } = useEstimate();
  const { invest, pending: investing } = useStartInvestment();
  const idempotency = useIdempotencyKey();
  const asked = useRef(0);

  const lockDays = plan ? lockFor(plan, lowRiskLock) : null;
  const cents = parseAmount(amountText);
  const amountProblem = checkInvestAmount(cents, product.limits, money);
  const needCents = cents !== null && !amountProblem ? shortfallCents(cents, summary.availableCents) : 0;

  // Coming back from Deposit: the plan and amount they had before. Read after hydration
  // (undefined until then), and applied while rendering, so the empty form never flashes.
  const draftRaw = useSyncExternalStore(noSubscribe, () => readDraftRaw(product.slug), () => undefined);
  const [restored, setRestored] = useState(false);
  if (draftRaw !== undefined && !restored) {
    setRestored(true);
    const draft = parseDraft(draftRaw);
    if (draft) {
      if (product.plans.includes(draft.plan)) setPlan(draft.plan);
      setLowRiskLock(draft.lowRiskLock);
      setAmountTextRaw(draft.amountText);
    }
  }
  useEffect(() => {
    if (restored) writeDraft(product.slug, null);
  }, [restored, product.slug]);

  // The estimate follows the amount, once typing pauses. A late answer for an old amount is dropped.
  useEffect(() => {
    if (stage.name !== "form" || !plan || lockDays === null || cents === null || amountProblem) return;
    const ask = ++asked.current;
    const timer = setTimeout(async () => {
      const res = await estimate(product.slug, plan, lockDays, cents);
      if (ask !== asked.current) return;
      setPreview(res.ok ? res.data : null);
      setPreviewError(res.ok ? null : res.error.message);
    }, ESTIMATE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [stage.name, plan, lockDays, cents, amountProblem, product.slug, estimate]);

  const shownPreview = preview && cents !== null && !amountProblem && preview.amountCents === cents ? preview : null;

  // Each step starts at the top, so its heading and "Change amount" are in view.
  const shownStage = useRef(stage.name);
  useEffect(() => {
    if (shownStage.current === stage.name) return;
    shownStage.current = stage.name;
    window.scrollTo({ top: 0 });
  }, [stage.name]);

  function setAmountText(text: string) {
    setAmountTextRaw(text.replace(/[^\d.,]/g, ""));
    setFields((prev) => {
      const next = { ...prev };
      delete next.amount;
      return next;
    });
    setNotice(null);
  }

  /** Asks for the estimate for the current choices and moves to the review; a new attempt gets a new key. */
  async function openReview(amount: number, message: string | null) {
    if (!plan || lockDays === null) return;
    setError(null);
    setReviewing(true);
    const res = await estimate(product.slug, plan, lockDays, amount);
    setReviewing(false);
    if (!res.ok) {
      setStage({ name: "form" });
      if (res.error.fields?.amount) return setFields({ amount: res.error.fields.amount });
      return setError(res.error.message);
    }
    idempotency.renew();
    setAcceptedRisk(false);
    setNotice(message);
    setStage({ name: "review", estimate: res.data });
  }

  async function review(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!plan) return setFields({ plan: "Choose a plan." });
    if (amountProblem || cents === null) return setFields({ amount: amountProblem ?? "Enter an amount, for example 250.00" });
    setFields({});
    if (needCents > 0) return goDeposit();
    await openReview(cents, null);
  }

  /** "Deposit $350 to invest": keeps the choices for the way back. */
  function goDeposit() {
    if (plan) writeDraft(product.slug, JSON.stringify({ plan, lowRiskLock, amountText }));
    router.push(depositHref({ needCents, product: product.slug }));
  }

  async function confirm() {
    if (stage.name !== "review" || !plan || lockDays === null) return;
    if (!acceptedRisk) {
      setFields({ acceptedRisk: "Tick this to continue" });
      // The box can be below the fold on a phone: bring it into view.
      return document.getElementById(RISK_BOX_ID)?.focus();
    }
    setFields({});
    setError(null);
    const amount = stage.estimate.amountCents;
    const res = await invest(
      { productSlug: product.slug, plan, lockDays, amountCents: amount, autoRenew, acceptedRisk: true },
      idempotency.key,
    );
    if (res.ok) {
      writeDraft(product.slug, null);
      setNotice(null);
      setStage({ name: "done", investment: res.data });
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(15);
      // The money left Available: the balance in the top bar is rendered on the server.
      return router.refresh();
    }

    const { code, message, spaceLeftCents } = res.error;
    if (code === "kyc_required") return router.push(identityPathFor(product.slug));
    if (code === "campaign_closed") return setStage({ name: "closed", message });
    if (code === "not_enough_space") {
      if (spaceLeftCents === undefined || spaceLeftCents < product.limits.minInvestmentCents) {
        return setStage({ name: "closed", message: "This product just filled up. Your money is still in your wallet." });
      }
      setAmountTextRaw(centsToInput(spaceLeftCents));
      return openReview(spaceLeftCents, `Only ${money(spaceLeftCents)} of space is left. We've changed your amount to ${money(spaceLeftCents)}.`);
    }
    if (code === "below_minimum" || code === "above_maximum" || code === "validation_failed") {
      setStage({ name: "form" });
      return res.error.fields?.amount ? setFields({ amount: res.error.fields.amount }) : setError(message);
    }
    if (code === "insufficient_funds") {
      setStage({ name: "form" });
      setError(message);
      // The balance changed somewhere else: show the new one.
      return router.refresh();
    }
    setError(UNSURE.has(code) ? UNSURE_MESSAGE : message);
  }

  return {
    stage,
    plan,
    pickPlan: (next: Plan) => {
      setPlan(next);
      setFields({});
    },
    lowRiskLock,
    pickLock: setLowRiskLock,
    lockDays,
    amountText,
    setAmountText,
    needCents,
    estimate: shownPreview,
    estimating,
    reviewing,
    estimateError: shownPreview || amountProblem ? null : previewError,
    /** Why the typed amount gets no estimate ("The smallest investment is $50.00"); null when nothing is typed. */
    amountHint: amountText.trim() ? amountProblem : null,
    fields,
    error,
    notice,
    autoRenew,
    setAutoRenew,
    acceptedRisk,
    setAcceptedRisk: (on: boolean) => {
      setAcceptedRisk(on);
      if (on) setFields({});
    },
    investing,
    review,
    goDeposit,
    confirm,
    backToForm: () => {
      setError(null);
      setNotice(null);
      setFields({});
      setStage({ name: "form" });
    },
  };
}

/**
 * Cancel within 15 minutes (flow F7): the minutes left, the sheet that says
 * what comes back, and the cancelled investment once it is done.
 */
export function useCancelFlow(initial: Investment) {
  const router = useRouter();
  const [investment, setInvestment] = useState(initial);
  // A refreshed page brings a newer investment from the server: show that one.
  // Compared by content, so a parent passing an equal copy changes nothing.
  const initialKey = JSON.stringify(initial);
  const [seen, setSeen] = useState(initialKey);
  if (initialKey !== seen) {
    setSeen(initialKey);
    setInvestment(initial);
  }
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { cancel, pending } = useCancelInvestment();
  const idempotency = useIdempotencyKey();
  const msLeft = useCountdown(investment.cancellableUntil);
  const canCancel = investment.status === "active" && msLeft !== null && msLeft > 0;

  async function confirmCancel() {
    setError(null);
    const res = await cancel(investment.id, idempotency.key);
    if (res.ok) {
      setInvestment(res.data);
      setOpen(false);
      return router.refresh();
    }
    setError(UNSURE.has(res.error.code) ? "We couldn't confirm the cancellation. Try again: it won't be cancelled twice." : res.error.message);
  }

  return {
    investment,
    cancelled: investment.status === "cancelled",
    msLeft,
    canCancel,
    open,
    error,
    pending,
    askCancel: () => {
      setError(null);
      setOpen(true);
    },
    keep: () => setOpen(false),
    confirmCancel,
  };
}
