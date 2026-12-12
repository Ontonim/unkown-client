"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useStartRoundInvestment } from "@/hooks/invest/useInvest";
import { useIdempotencyKey } from "@/hooks/shared/useIdempotencyKey";
import { RISK_BOX_ID, UNSURE, UNSURE_MESSAGE } from "@/hooks/invest/useInvestScreens";
import { identityPathFor } from "@/lib/account/account";
import { checkInvestAmount, shortfallCents } from "@/lib/invest/invest";
import { rangePayout, roundPhases, slotPayout, slotRange, type PayoutRange } from "@/lib/invest/round";
import { useNow } from "@/hooks/shared/useNow";
import { formatCents } from "@/lib/utils/format";
import { centsToInput, parseAmount } from "@/lib/wallet/amount";
import { depositHref } from "@/lib/wallet/deposit";
import type { ProductDetail, RoundInfo } from "@/types/browse";
import type { Investment } from "@/types/investment";
import type { WalletSummary } from "@/types/wallet";

export type RoundStage =
  { name: "form" } | { name: "review"; amountCents: number } | { name: "done"; investment: Investment } | { name: "closed"; message: string };

/**
 * Invest in a funding round: an amount (and a slot for High risk), a review
 * with the risk box, then done with 5 minutes to cancel. Low risk shows what
 * comes back on the payout day, worked out here from the fixed percent; High
 * risk's result stays hidden until the slot ends, so there is no estimate.
 */
export function useRoundInvestFlow(product: ProductDetail, round: RoundInfo, summary: WalletSummary) {
  const router = useRouter();
  const money = (cents: number) => formatCents(cents, summary.currency);
  const high = round.plan === "high_risk";
  const [slot, setSlot] = useState<number | null>(high && round.slotHours.length === 1 ? round.slotHours[0] : null);
  const [amountText, setAmountTextRaw] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [stage, setStage] = useState<RoundStage>({ name: "form" });
  const [acceptedRisk, setAcceptedRisk] = useState(false);
  const { invest, pending: investing } = useStartRoundInvestment();
  const idempotency = useIdempotencyKey();

  const cents = parseAmount(amountText);
  const amountProblem = checkInvestAmount(cents, product.limits, money);
  const needCents = cents !== null && !amountProblem ? shortfallCents(cents, summary.availableCents) : 0;
  // Only ranges: the exact result stays hidden until payout (Low risk) or the slot's end (High risk).
  const payoutFor = (amount: number | null): PayoutRange | null => {
    if (amount === null) return null;
    if (!high) return round.returnRange ? rangePayout(amount, round.returnRange) : null;
    const s = slotRange(round, slot);
    return s ? slotPayout(amount, s) : null;
  };
  const validCents = amountProblem ? null : cents;

  function openReview(amount: number, message: string | null) {
    idempotency.renew();
    setAcceptedRisk(false);
    setError(null);
    setNotice(message);
    setStage({ name: "review", amountCents: amount });
    window.scrollTo({ top: 0 });
  }

  function backToForm() {
    setError(null);
    setNotice(null);
    setFields({});
    setStage({ name: "form" });
  }

  function review(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (high && slot === null) return setFields({ slot: "Choose a slot." });
    if (amountProblem || cents === null) return setFields({ amount: amountProblem ?? "Enter an amount, for example 250.00" });
    setFields({});
    if (needCents > 0) return router.push(depositHref({ needCents, product: product.slug }));
    openReview(cents, null);
  }

  async function confirm() {
    if (stage.name !== "review") return;
    if (!acceptedRisk) {
      setFields({ acceptedRisk: "Tick this to continue" });
      return document.getElementById(RISK_BOX_ID)?.focus();
    }
    setFields({});
    setError(null);
    const res = await invest(
      { productSlug: product.slug, plan: round.plan, slotHours: high ? slot : null, amountCents: stage.amountCents, acceptedRisk: true },
      idempotency.key,
    );
    if (res.ok) {
      setNotice(null);
      setStage({ name: "done", investment: res.data });
      window.scrollTo({ top: 0 });
      return router.refresh();
    }
    const { code, message, spaceLeftCents } = res.error;
    if (code === "kyc_required") return router.push(identityPathFor(product.slug));
    if (code === "campaign_closed") return setStage({ name: "closed", message });
    if (code === "not_enough_space") {
      if (spaceLeftCents === undefined || spaceLeftCents < product.limits.minInvestmentCents) {
        return setStage({ name: "closed", message: "This round just filled up. Your money is still in your wallet." });
      }
      setAmountTextRaw(centsToInput(spaceLeftCents));
      return openReview(spaceLeftCents, `Only ${money(spaceLeftCents)} of space is left. We've changed your amount to ${money(spaceLeftCents)}.`);
    }
    if (code === "insufficient_funds" || code === "below_minimum" || code === "above_maximum" || code === "validation_failed") {
      backToForm();
      if (res.error.fields?.amount) setFields({ amount: res.error.fields.amount });
      else if (res.error.fields?.slotHours) setFields({ slot: res.error.fields.slotHours });
      else setError(message);
      return code === "insufficient_funds" ? router.refresh() : undefined;
    }
    setError(UNSURE.has(code) ? UNSURE_MESSAGE : message);
  }

  return {
    stage,
    high,
    slot,
    pickSlot: (hours: number) => {
      setSlot(hours);
      setFields({});
    },
    amountText,
    setAmountText: (text: string) => {
      setAmountTextRaw(text.replace(/[^\d.,]/g, ""));
      setFields({});
      setNotice(null);
    },
    /** The typed amount when it can be invested; null otherwise. */
    amountCents: validCents,
    /** What could come back for the typed amount (a range); null when it can't be worked out. */
    payoutRange: payoutFor(validCents),
    /** What could come back for the amount on the review. */
    reviewPayoutRange: stage.name === "review" ? payoutFor(stage.amountCents) : null,
    amountHint: amountText.trim() ? amountProblem : null,
    needCents,
    fields,
    error,
    unsure: error === UNSURE_MESSAGE,
    notice,
    acceptedRisk,
    setAcceptedRisk: (on: boolean) => {
      setAcceptedRisk(on);
      if (on) setFields({});
    },
    investing,
    review,
    confirm,
    backToForm,
  };
}

/** The steps of a round and where it is now, updated every minute; null until the page has the time. */
export function useRoundPhases(round: RoundInfo, campaign: ProductDetail["campaign"]) {
  const now = useNow(60_000);
  return now === null ? null : roundPhases(round, campaign, now);
}
