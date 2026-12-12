import type { Page } from "@/types/browse";
import type {
  CryptoTransfer,
  DepositAddress,
  DepositOption,
  DepositRequest,
  DepositSubmitResult,
  DepositToken,
  PendingConfirmation,
  WalletTransaction,
  WithdrawalAddress,
  WithdrawalQuote,
} from "@/types/wallet";
import {
  array,
  boolean,
  either,
  formatFailure,
  integer,
  isoDateTime,
  map,
  nullable,
  object,
  oneOf,
  string,
  withDefault,
  type DecodeFailure,
  type Decoder,
} from "@/lib/api/decode";
import { ASSETS, isAsset, isNetwork, NETWORKS } from "@/lib/wallet/crypto";

/**
 * Decoders for Step 4 (docs/backend-docs/05-wallet.md): deposits, withdrawals,
 * withdrawal addresses and history.
 *
 * - A coin or network the app doesn't know yet is hidden as an option (the
 *   item is left out of deposit options and saved addresses), but shown as
 *   the code the API sent in the history.
 * - In lists, one broken item is dropped and logged; the rest still show.
 */

const dropped = (what: string) => (f: DecodeFailure) =>
  console.error(`[api contract] dropped ${what}: ${formatFailure(f)}`);
const listOf = <T>(item: Decoder<T>, what: string) => array(item, { skipInvalid: true, onSkip: dropped(what) });

const asset = oneOf(ASSETS);
const network = oneOf(NETWORKS);

const depositOption: Decoder<DepositOption> = object({
  asset: string,
  network: string,
  depositsOpen: boolean,
  withdrawalsOpen: boolean,
  minDepositCents: integer,
  minWithdrawalCents: integer,
  confirmationsRequired: nullable(integer),
  typicalMinutes: integer,
}) as Decoder<DepositOption>;

/** 36. GET /wallet/deposit-options. Pairs with a coin or network the app doesn't know are left out. */
export const depositOptions: Decoder<{ currency: string; options: DepositOption[] }> = map(
  object({ currency: string, options: listOf(depositOption, "deposit option") }),
  (body) => ({ currency: body.currency, options: body.options.filter((o) => isAsset(o.asset) && isNetwork(o.network)) }),
);

/** 37. GET /wallet/deposit-address */
export const depositAddress: Decoder<DepositAddress> = object({
  asset,
  network,
  address: string,
  memo: nullable(string),
  minDepositCents: integer,
  confirmationsRequired: nullable(integer),
});

/** 37b. A deposit request: our address and the amount to send, for 10 minutes. */
export const depositRequest: Decoder<DepositRequest> = object({
  id: string,
  asset,
  network,
  address: string,
  amountCents: integer,
  exactCents: integer,
  exactAmount: string,
  status: oneOf(["open", "paid", "expired", "cancelled"] as const),
  expiresAt: isoDateTime,
  createdAt: isoDateTime,
  paidAt: withDefault(nullable(isoDateTime), null),
  transactionId: withDefault(nullable(string), null),
  txHash: withDefault(nullable(string), null),
  explorerUrl: withDefault(nullable(string), null),
  failCode: withDefault(nullable(string), null),
  failNote: withDefault(nullable(string), null),
  refCode: withDefault(nullable(string), null),
});

/** 37a. The secret token for one deposit. */
export const depositToken: Decoder<DepositToken> = object({
  token: string,
  network,
  asset,
  expiresAt: isoDateTime,
  minDepositCents: integer,
});

/** 37c. The answer to Submit. */
export const depositSubmit: Decoder<DepositSubmitResult> = object({
  result: oneOf(["paid", "checking", "failed", "review"] as const),
  code: withDefault(nullable(string), null),
  message: withDefault(nullable(string), null),
  request: depositRequest,
});

export const currentDepositRequest: Decoder<{ request: DepositRequest | null }> = object({ request: nullable(depositRequest) });

const cryptoTransfer: Decoder<CryptoTransfer> = object({
  asset: string,
  network: string,
  address: string,
  txHash: nullable(string),
  // Only an https link opens: anything else would be a way to run script from a link.
  explorerUrl: map(nullable(string), (url) => (url && /^https:\/\//i.test(url) ? url : null)),
  confirmations: nullable(integer),
  confirmationsRequired: nullable(integer),
});

/** 34, 35. One transaction. Unknown type reads as "other", unknown status as "pending". */
export const walletTransaction: Decoder<WalletTransaction> = object({
  id: string,
  type: oneOf(
    ["deposit", "withdrawal", "invest", "invest_cancel", "payout", "transaction_fee", "withdrawal_fee", "network_fee", "other"],
    "other",
  ),
  status: oneOf(["pending", "completed", "failed", "reversed"], "pending"),
  currency: string,
  amountCents: integer,
  feeCents: integer,
  reference: string,
  investmentId: nullable(string),
  createdAt: isoDateTime,
  completedAt: nullable(isoDateTime),
  crypto: nullable(cryptoTransfer),
});

/** 34. GET /wallet/transactions: a page of history. */
export const transactionPage: Decoder<Page<WalletTransaction>> = object({
  data: listOf(walletTransaction, "transaction"),
  nextCursor: nullable(string),
});

/** 38. GET /wallet/withdrawals/quote */
export const withdrawalQuote: Decoder<WithdrawalQuote> = object({
  quoteId: string,
  currency: string,
  amountCents: integer,
  profitPartCents: integer,
  feeCents: integer,
  networkFeeCents: integer,
  receiveCents: integer,
  asset,
  network,
  arrivesBy: isoDateTime,
  expiresAt: isoDateTime,
});

/** 41. One saved address. An unknown status reads as "cooling_off": nothing is sent to it by mistake. */
export const withdrawalAddress: Decoder<WithdrawalAddress> = object({
  id: string,
  label: string,
  asset,
  network,
  address: string,
  status: oneOf(["cooling_off", "ready"], "cooling_off"),
  readyAt: isoDateTime,
  createdAt: isoDateTime,
});

/** 41. GET /withdrawal-addresses: `{ data: [...] }` (rule 7), or the list itself. */
export const withdrawalAddressList: Decoder<WithdrawalAddress[]> = either(
  map(object({ data: listOf(withdrawalAddress, "withdrawal address") }), (body) => body.data),
  listOf(withdrawalAddress, "withdrawal address"),
);

/** 39, 42. POST /wallet/withdrawals and POST /withdrawal-addresses: the id the SMS code confirms. */
export const pendingConfirmation: Decoder<PendingConfirmation> = map(object({ id: string }), ({ id }) => ({ id }));
