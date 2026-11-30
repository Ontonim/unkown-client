import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { read } from "@/lib/api/browse-data";
import {
  depositAddress,
  depositOptions,
  transactionPage,
  walletTransaction,
  withdrawalAddressList,
} from "@/lib/api/schemas/wallet";
import type { Page } from "@/types/browse";
import type {
  CryptoAsset,
  CryptoNetwork,
  DepositAddress,
  DepositOption,
  TransactionFilter,
  WalletTransaction,
  WithdrawalAddress,
} from "@/types/wallet";

/**
 * Step 4 reads (docs/backend-docs/05-wallet.md). Server-only: the wallet pages
 * call these, and the wallet server actions reuse them. Every answer is
 * checked against its decoder; there is no sample data.
 */

const enc = encodeURIComponent;

/** The query for GET /wallet/transactions: a filter, a page cursor and a page size. */
export function transactionsPath(filter: TransactionFilter, cursor?: string, limit?: number): string {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("type", filter);
  if (cursor) params.set("cursor", cursor);
  if (limit) params.set("limit", String(limit));
  const search = params.toString();
  return `/wallet/transactions${search ? `?${search}` : ""}`;
}

/** 34. GET /wallet/transactions */
export const getTransactions = cache(
  (filter: TransactionFilter, cursor?: string, limit?: number): Promise<ApiResult<Page<WalletTransaction>>> =>
    read(transactionsPath(filter, cursor, limit), transactionPage),
);

/** 35. GET /wallet/transactions/{id} */
export const getTransaction = cache(
  (id: string): Promise<ApiResult<WalletTransaction>> => read(`/wallet/transactions/${enc(id)}`, walletTransaction),
);

/** 36. GET /wallet/deposit-options */
export const getDepositOptions = cache(
  (): Promise<ApiResult<{ currency: string; options: DepositOption[] }>> => read("/wallet/deposit-options", depositOptions),
);

/** 37. GET /wallet/deposit-address */
export const getDepositAddress = cache(
  (asset: CryptoAsset, network: CryptoNetwork): Promise<ApiResult<DepositAddress>> =>
    read(`/wallet/deposit-address?asset=${enc(asset)}&network=${enc(network)}`, depositAddress),
);

/** 41. GET /withdrawal-addresses */
export const getWithdrawalAddresses = cache(
  (): Promise<ApiResult<WithdrawalAddress[]>> => read("/withdrawal-addresses", withdrawalAddressList),
);
