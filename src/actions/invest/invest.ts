"use server";

import { universalApi, type ApiResult } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import { errors, invalid } from "@/lib/api/errors";
import { investEstimate, investment } from "@/lib/api/schemas/investment";
import { isSlug } from "@/lib/browse/query";
import { isLockFor, isPlan } from "@/lib/invest/invest";
import { isRoundSlot } from "@/lib/invest/round";
import { MAX_AMOUNT_CENTS } from "@/lib/wallet/amount";
import type { InvestEstimate, Investment, NewInvestment, NewRoundInvestment, Plan } from "@/types/investment";
import type { ActionResult } from "@/types/shared";

/**
 * Invest: endpoints 28 and 44 to 46 (docs/backend-docs/06-invest.md). Each
 * action re-checks its input, because server actions are public endpoints.
 * Starting and cancelling carry the Idempotency-Key the screen made for that
 * attempt, so pressing the button twice never invests or refunds twice.
 */

/** Plain-English messages for the invest error codes. */
const messages: Record<string, string> = {
  kyc_required: "Finish your identity check to invest.",
  insufficient_funds: "You don't have enough Available in your wallet for this amount.",
  campaign_closed: "This product just closed to new investments. Your money is still in your wallet.",
  cancel_window_passed: "This investment can no longer be cancelled. The time to cancel has passed.",
};

/** The API's message where it says more than ours: the limits name the amount. */
const keepApiMessage = new Set(["below_minimum", "above_maximum"]);

/** Errors about the amount are shown under the amount field. */
const amountCodes = new Set(["below_minimum", "above_maximum"]);

function toAction<T>(res: ApiResult<T>): ActionResult<T> {
  if (res.ok) return { ok: true, data: res.data };
  const { code } = res.error;
  const message = keepApiMessage.has(code) ? undefined : messages[code];
  const fields = amountCodes.has(code) ? { ...res.error.fields, amount: res.error.fields?.amount ?? res.error.message } : res.error.fields;
  return { ok: false, error: { ...res.error, ...(message ? { message } : {}), ...(fields ? { fields } : {}) } };
}

const bad = (field: string, message: string) => ({ ok: false as const, error: invalid({ [field]: message }) });
const notConfigured = () => ({ ok: false as const, error: errors.notConfigured() });

const ID = /^[A-Za-z0-9_-]{1,64}$/;
const isId = (v: unknown): v is string => typeof v === "string" && ID.test(v);
const isKey = (v: unknown): v is string => typeof v === "string" && /^[0-9a-fA-F-]{16,64}$/.test(v);
const isCents = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v > 0 && v <= MAX_AMOUNT_CENTS;

const PAGE_PROBLEM = "Something went wrong on this page. Refresh it and try again.";

/** 28. The three cases for an amount, after fees, and when the money would come back. */
export async function loadEstimate(slug: string, plan: Plan, lockDays: number, amountCents: number): Promise<ActionResult<InvestEstimate>> {
  if (!isSlug(slug)) return bad("product", "This product can't be found.");
  if (!isPlan(plan) || !isLockFor(plan, lockDays)) return bad("plan", "Choose a plan.");
  if (!isCents(amountCents)) return bad("amount", "Enter an amount, for example 250.00");
  if (!isApiConfigured()) return notConfigured();
  const endpoint = `/products/${encodeURIComponent(slug)}/estimate?plan=${plan}&lockDays=${lockDays}&amountCents=${amountCents}`;
  return toAction(checked(await universalApi({ endpoint }), investEstimate, "GET /products/{slug}/estimate"));
}

/** 44. Starts an investment from the Available balance. */
export async function startInvestment(input: NewInvestment, idempotencyKey: string): Promise<ActionResult<Investment>> {
  if (!isSlug(input?.productSlug)) return bad("product", "This product can't be found.");
  if (!isPlan(input.plan) || !isLockFor(input.plan, input.lockDays)) return bad("plan", "Choose a plan.");
  if (!isCents(input.amountCents)) return bad("amount", "Enter an amount, for example 250.00");
  if (typeof input.autoRenew !== "boolean") return bad("autoRenew", PAGE_PROBLEM);
  if (input.acceptedRisk !== true) return bad("acceptedRisk", "Tick this to continue");
  if (!isKey(idempotencyKey)) return bad("amount", PAGE_PROBLEM);
  if (!isApiConfigured()) return notConfigured();
  const res = await universalApi({
    endpoint: "/investments",
    method: "POST",
    data: {
      productSlug: input.productSlug,
      plan: input.plan,
      lockDays: input.lockDays,
      amountCents: input.amountCents,
      autoRenew: input.autoRenew,
      acceptedRisk: true,
    },
    idempotencyKey,
  });
  return toAction(checked(res, investment, "POST /investments"));
}

/**
 * 44, funding round. No lock: Low risk runs to the round's payout day, High
 * risk runs the chosen slot from now. Never renewed.
 */
export async function startRoundInvestment(input: NewRoundInvestment, idempotencyKey: string): Promise<ActionResult<Investment>> {
  if (!isSlug(input?.productSlug)) return bad("product", "This product can't be found.");
  if (!isPlan(input.plan)) return bad("plan", "Choose a plan.");
  if (input.plan === "high_risk" ? !isRoundSlot(input.slotHours) : input.slotHours !== null) return bad("slotHours", "Choose a slot.");
  if (!isCents(input.amountCents)) return bad("amount", "Enter an amount, for example 250.00");
  if (input.acceptedRisk !== true) return bad("acceptedRisk", "Tick this to continue");
  if (!isKey(idempotencyKey)) return bad("amount", PAGE_PROBLEM);
  if (!isApiConfigured()) return notConfigured();
  const res = await universalApi({
    endpoint: "/investments",
    method: "POST",
    data: {
      productSlug: input.productSlug,
      plan: input.plan,
      slotHours: input.slotHours,
      amountCents: input.amountCents,
      autoRenew: false,
      acceptedRisk: true,
    },
    idempotencyKey,
  });
  return toAction(checked(res, investment, "POST /investments"));
}

/** 45. Cancels within the cancel window (15 minutes, 5 for a funding round); the money goes back to Available with no fees. */
export async function cancelInvestment(id: string, idempotencyKey: string): Promise<ActionResult<Investment>> {
  if (!isId(id)) return bad("id", "This investment can't be cancelled.");
  if (!isKey(idempotencyKey)) return bad("id", PAGE_PROBLEM);
  if (!isApiConfigured()) return notConfigured();
  const res = await universalApi({ endpoint: `/investments/${encodeURIComponent(id)}/cancel`, method: "POST", idempotencyKey });
  return toAction(checked(res, investment, "POST /investments/{id}/cancel"));
}

/** 46. Turns auto-renew on or off. */
export async function setAutoRenew(id: string, autoRenew: boolean): Promise<ActionResult<Investment>> {
  if (!isId(id)) return bad("id", "This investment can't be changed.");
  if (typeof autoRenew !== "boolean") return bad("autoRenew", PAGE_PROBLEM);
  if (!isApiConfigured()) return notConfigured();
  const res = await universalApi({ endpoint: `/investments/${encodeURIComponent(id)}`, method: "PATCH", data: { autoRenew } });
  return toAction(checked(res, investment, "PATCH /investments/{id}"));
}
