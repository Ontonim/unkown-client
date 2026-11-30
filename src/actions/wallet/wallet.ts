"use server";

import { universalApi, type ApiResult } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import { errors, invalid } from "@/lib/api/errors";
import { getWalletSummary } from "@/lib/api/investor-data";
import { pendingConfirmation, walletTransaction, withdrawalAddress, withdrawalQuote } from "@/lib/api/schemas/wallet";
import { getDepositAddress, getTransactions } from "@/lib/api/wallet-data";
import { MAX_AMOUNT_CENTS } from "@/lib/wallet/amount";
import { checkNewAddress, isAsset, isNetwork } from "@/lib/wallet/crypto";
import { isTransactionFilter } from "@/lib/wallet/format";
import type { Page } from "@/types/browse";
import type { ActionResult } from "@/types/shared";
import type {
  CryptoAsset,
  CryptoNetwork,
  DepositAddress,
  NewWithdrawalAddress,
  PendingConfirmation,
  TransactionFilter,
  WalletActivity,
  WalletTransaction,
  WithdrawalAddress,
  WithdrawalQuote,
} from "@/types/wallet";

/**
 * The wallet: endpoints 34 to 43 (docs/backend-docs/05-wallet.md). Each
 * action re-checks its input, because server actions are public endpoints.
 * Money-moving POSTs carry the Idempotency-Key the screen made for that
 * attempt, so pressing the button twice never moves money twice.
 */

/** Plain-English messages for the wallet's error codes. */
const messages: Record<string, string> = {
  quote_expired: "The fees changed. Check the new amount.",
  address_cooling_off: "You can't withdraw to this address yet. New addresses are ready 24 hours after you add them. This keeps your money safe.",
  insufficient_funds: "That's more than your Available balance.",
  duplicate_address: "You've already saved this address for this coin and network.",
  invalid_otp: "That code isn't right. Check the text message and try again.",
  otp_invalid: "That code isn't right. Check the text message and try again.",
  otp_expired: "That code has expired. Go back and start again to get a new one.",
  kyc_required: "Finish your identity check to add money or withdraw.",
};

/** The API's message where it says more than ours (below_minimum names the amount). */
const keepApiMessage = new Set(["below_minimum"]);

function toAction<T>(res: ApiResult<T>): ActionResult<T> {
  if (res.ok) return { ok: true, data: res.data };
  const message = keepApiMessage.has(res.error.code) ? undefined : messages[res.error.code];
  const fields =
    res.error.code === "invalid_address" ? { ...res.error.fields, address: res.error.fields?.address ?? "This isn't a valid address for that network." } : res.error.fields;
  return { ok: false, error: { ...res.error, ...(message ? { message } : {}), ...(fields ? { fields } : {}) } };
}

const bad = (field: string, message: string) => ({ ok: false as const, error: invalid({ [field]: message }) });
const notConfigured = () => ({ ok: false as const, error: errors.notConfigured() });

const ID = /^[A-Za-z0-9_-]{1,64}$/;
const isId = (v: unknown): v is string => typeof v === "string" && ID.test(v);
const isCursor = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 500;
const isCode = (v: unknown): v is string => typeof v === "string" && /^\d{4,8}$/.test(v);
const isKey = (v: unknown): v is string => typeof v === "string" && /^[0-9a-fA-F-]{16,64}$/.test(v);
const isCents = (v: unknown): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v > 0 && v <= MAX_AMOUNT_CENTS;

/* ----------------------------------------------------------------------------
 * Reads after the screen has loaded
 * ------------------------------------------------------------------------- */

/** 34. A page of history; no cursor for the first page. */
export async function loadTransactions(filter: TransactionFilter, cursor: string | null): Promise<ActionResult<Page<WalletTransaction>>> {
  if (!isTransactionFilter(filter)) return bad("type", "Choose what to show.");
  if (cursor !== null && !isCursor(cursor)) return bad("cursor", "Missing page.");
  return toAction(await getTransactions(filter, cursor ?? undefined));
}

/** Summary and the latest movements: the Deposit screen asks every 15 seconds while it is open. */
export async function loadWalletActivity(): Promise<ActionResult<WalletActivity>> {
  const [summary, latest] = await Promise.all([getWalletSummary(), getTransactions("all", undefined, 5)]);
  if (!summary.ok) return toAction(summary);
  if (!latest.ok) return toAction(latest);
  return { ok: true, data: { summary: summary.data, latest: latest.data.data } };
}

/** 37. The investor's own address for a coin and network. */
export async function loadDepositAddress(asset: CryptoAsset, network: CryptoNetwork): Promise<ActionResult<DepositAddress>> {
  if (!isAsset(asset) || !isNetwork(network)) return bad("network", "Choose a coin and a network.");
  return toAction(await getDepositAddress(asset, network));
}

/* ----------------------------------------------------------------------------
 * Withdraw (38 to 40)
 * ------------------------------------------------------------------------- */

/** 38. Fees and what arrives, before the investor confirms. */
export async function quoteWithdrawal(amountCents: number, addressId: string): Promise<ActionResult<WithdrawalQuote>> {
  if (!isCents(amountCents)) return bad("amount", "Enter an amount, for example 250.00");
  if (!isId(addressId)) return bad("addressId", "Choose where to send it.");
  if (!isApiConfigured()) return notConfigured();
  const endpoint = `/wallet/withdrawals/quote?amountCents=${amountCents}&addressId=${encodeURIComponent(addressId)}`;
  return toAction(checked(await universalApi({ endpoint }), withdrawalQuote, "GET /wallet/withdrawals/quote"));
}

/** 39. Asks for the withdrawal; the API sends an SMS code to confirm it. */
export async function requestWithdrawal(
  input: { amountCents: number; addressId: string; quoteId: string },
  idempotencyKey: string,
): Promise<ActionResult<PendingConfirmation>> {
  if (!isCents(input?.amountCents)) return bad("amount", "Enter an amount, for example 250.00");
  if (!isId(input.addressId)) return bad("addressId", "Choose where to send it.");
  if (!isId(input.quoteId)) return bad("quoteId", "The fees changed. Check the new amount.");
  if (!isKey(idempotencyKey)) return bad("amount", "Something went wrong on this page. Refresh it and try again.");
  if (!isApiConfigured()) return notConfigured();
  const res = await universalApi({
    endpoint: "/wallet/withdrawals",
    method: "POST",
    data: { amountCents: input.amountCents, addressId: input.addressId, quoteId: input.quoteId },
    idempotencyKey,
  });
  return toAction(checked(res, pendingConfirmation, "POST /wallet/withdrawals"));
}

/** 40. Confirms the withdrawal with the SMS code; answers with the withdrawal transaction. */
export async function confirmWithdrawal(id: string, code: string): Promise<ActionResult<WalletTransaction>> {
  if (!isId(id)) return bad("code", "Start the withdrawal again.");
  if (!isCode(code)) return bad("code", "Enter the code from the text message.");
  if (!isApiConfigured()) return notConfigured();
  const res = await universalApi({ endpoint: `/wallet/withdrawals/${encodeURIComponent(id)}/confirm`, method: "POST", data: { code } });
  return toAction(checked(res, walletTransaction, "POST /wallet/withdrawals/{id}/confirm"));
}

/* ----------------------------------------------------------------------------
 * Withdrawal addresses (41 to 43)
 * ------------------------------------------------------------------------- */

/** 42. Saves a new address; the API sends an SMS code to confirm it. */
export async function addWithdrawalAddress(input: NewWithdrawalAddress, idempotencyKey: string): Promise<ActionResult<PendingConfirmation>> {
  const fields = checkNewAddress(input);
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  if (!isKey(idempotencyKey)) return bad("label", "Something went wrong on this page. Refresh it and try again.");
  if (!isApiConfigured()) return notConfigured();
  const res = await universalApi({
    endpoint: "/withdrawal-addresses",
    method: "POST",
    data: { label: input.label.trim(), asset: input.asset, network: input.network, address: input.address.trim() },
    idempotencyKey,
  });
  return toAction(checked(res, pendingConfirmation, "POST /withdrawal-addresses"));
}

/** 42. Confirms the new address with the SMS code; it then cools off for 24 hours. */
export async function confirmWithdrawalAddress(id: string, code: string): Promise<ActionResult<WithdrawalAddress>> {
  if (!isId(id)) return bad("code", "Add the address again.");
  if (!isCode(code)) return bad("code", "Enter the code from the text message.");
  if (!isApiConfigured()) return notConfigured();
  const res = await universalApi({ endpoint: `/withdrawal-addresses/${encodeURIComponent(id)}/confirm`, method: "POST", data: { code } });
  return toAction(checked(res, withdrawalAddress, "POST /withdrawal-addresses/{id}/confirm"));
}

/** 43. Removes a saved address. */
export async function removeWithdrawalAddress(id: string): Promise<ActionResult<{ id: string }>> {
  if (!isId(id)) return bad("id", "This address can't be removed.");
  if (!isApiConfigured()) return notConfigured();
  const res = await universalApi({ endpoint: `/withdrawal-addresses/${encodeURIComponent(id)}`, method: "DELETE" });
  return res.ok ? { ok: true, data: { id } } : toAction(res);
}
