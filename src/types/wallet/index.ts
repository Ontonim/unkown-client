/**
 * Wallet shapes, as written in docs/backend-docs/02-app-shell.md and 05-wallet.md.
 * Money is integer minor units (cents), dates are ISO 8601 strings in UTC.
 */

/** GET /wallet/summary: the four parts of the balance, plus what happens next. */
export type WalletSummary = {
  /** ISO 4217: "USD" on this platform. Every amount in this response is in this currency. */
  currency: string;
  totalCents: number;
  /** Can be withdrawn or invested now. */
  availableCents: number;
  /** In Low risk investments until they unlock. */
  lockedLowRiskCents: number;
  /** In High risk investments until their 24-hour payout. */
  inHighRiskCents: number;
  /** Deposits not yet confirmed and withdrawals not yet sent. */
  pendingCents: number;
  /** Net profit not yet withdrawn; the 2.5% withdrawal fee applies to this part. */
  unwithdrawnProfitCents: number;
  nextUnlockAt: string | null;
  nextPayoutAt: string | null;
};

/*
 * Crypto money movement, as written in docs/backend-docs/05-wallet.md.
 * Money comes in and goes out as USDT only, credited at 1 coin = $1.00.
 * Balances stay in USD cents. The backend settles deposits and withdrawals from
 * its payment provider's webhooks; the app only reads the results below.
 */

/** Stablecoins the platform takes. An unknown value from the API is hidden as an option. */
export type CryptoAsset = "USDT" | "USDC";

/** Blockchain networks. An unknown value from the API is hidden as an option. */
export type CryptoNetwork = "TRC20" | "ERC20" | "BEP20";

/** GET /wallet/deposit-options: one coin on one network. */
export type DepositOption = {
  asset: CryptoAsset;
  network: CryptoNetwork;
  depositsOpen: boolean;
  withdrawalsOpen: boolean;
  minDepositCents: number;
  minWithdrawalCents: number;
  /** Null when the provider decides when a deposit is confirmed. */
  confirmationsRequired: number | null;
  typicalMinutes: number;
};

/** GET /wallet/deposit-address: the investor's own address for one coin and network. */
/**
 * A USDT deposit on TRON or BEP-20 (37a to 37d): one of our addresses and the
 * amount the investor typed, held for them for 10 minutes. They send it, paste
 * the transaction ID (TXID) and press Submit; the API checks it on the chain.
 */
export type DepositRequest = {
  id: string;
  asset: CryptoAsset;
  network: CryptoNetwork;
  address: string;
  /** What the investor asked for. */
  amountCents: number;
  /** What to send, to the cent (the same as amountCents). */
  exactCents: number;
  /** The same as coins, for copying: "100.00". */
  exactAmount: string;
  status: "open" | "paid" | "expired" | "cancelled";
  expiresAt: string;
  createdAt: string;
  paidAt: string | null;
  transactionId: string | null;
  txHash: string | null;
  explorerUrl: string | null;
  /** Why the last TXID didn't match (`amount_mismatch`, `wrong_address` and so on), and what to tell the investor. */
  failCode: string | null;
  failNote: string | null;
  /** 8 to 12 letters and numbers, like "482U1j3A62": the investor gives it to the admin if anything goes wrong. Null on old deposits. */
  refCode: string | null;
};

/**
 * 37a. The secret token the API gives when a network is picked. Only this
 * browser and the API know it; Submit sends it back with the TXID.
 */
export type DepositToken = {
  token: string;
  network: CryptoNetwork;
  asset: CryptoAsset;
  expiresAt: string;
  minDepositCents: number;
};

/**
 * 37c. What the chain said about a TXID: added, still checking, why not, or
 * "review": it matched, but another deposit of the same amount was open on
 * the same address at the same time, so the admin checks it by hand.
 */
export type DepositSubmitResult = {
  result: "paid" | "checking" | "failed" | "review";
  code: string | null;
  message: string | null;
  request: DepositRequest;
};

export type DepositAddress = {
  asset: CryptoAsset;
  network: CryptoNetwork;
  address: string;
  /** Only for networks that need a tag. Always null on today's three networks. */
  memo: string | null;
  minDepositCents: number;
  confirmationsRequired: number | null;
};

/**
 * On-chain details of a deposit, withdrawal or network fee. A coin or network
 * the app doesn't know yet is kept as the code the API sent, so the history
 * row still shows it (docs/backend-docs/05-wallet.md, enums).
 */
export type CryptoTransfer = {
  asset: CryptoAsset | (string & {});
  network: CryptoNetwork | (string & {});
  /** Deposit: our address. Withdrawal: the investor's address. */
  address: string;
  /** Null until a withdrawal is broadcast. */
  txHash: string | null;
  explorerUrl: string | null;
  /** Both null when the provider doesn't report confirmations. */
  confirmations: number | null;
  confirmationsRequired: number | null;
};

export type TransactionType =
  | "deposit"
  | "withdrawal"
  | "invest"
  | "invest_cancel"
  | "payout"
  | "transaction_fee"
  | "withdrawal_fee"
  | "network_fee"
  /** A type the app doesn't know yet: shown as "Other" with its reference. */
  | "other";

/** The history filter: everything, or one kind of movement. */
export type TransactionFilter = "all" | "deposit" | "withdrawal" | "invest" | "payout";

/** An unknown status reads as "pending": the app never claims money arrived when it can't tell. */
export type TransactionStatus = "pending" | "completed" | "failed" | "reversed";

/** GET /wallet/transactions and /wallet/transactions/{id}. */
export type WalletTransaction = {
  id: string;
  type: TransactionType;
  status: TransactionStatus;
  currency: string;
  /** Positive for money in, negative for money out. */
  amountCents: number;
  feeCents: number;
  reference: string;
  investmentId: string | null;
  createdAt: string;
  completedAt: string | null;
  /** Set for deposits, withdrawals and network fees; null for the rest. */
  crypto: CryptoTransfer | null;
};

/** GET /wallet/withdrawals/quote. receiveCents = amountCents − feeCents − networkFeeCents. */
export type WithdrawalQuote = {
  quoteId: string;
  currency: string;
  amountCents: number;
  profitPartCents: number;
  /** withdrawalFeePercent (2.5%) of profitPartCents, rounded down. */
  feeCents: number;
  /** Blockchain fee, always the investor's; 0 only when the chain charges nothing. */
  networkFeeCents: number;
  receiveCents: number;
  asset: CryptoAsset;
  network: CryptoNetwork;
  arrivesBy: string;
  expiresAt: string;
};

/** A new address is ready once confirmed, unless the rules set a cooling-off. */
export type WithdrawalAddressStatus = "cooling_off" | "ready";

/** GET /withdrawal-addresses: a wallet the investor saved to withdraw to. */
export type WithdrawalAddress = {
  id: string;
  label: string;
  asset: CryptoAsset;
  network: CryptoNetwork;
  address: string;
  status: WithdrawalAddressStatus;
  readyAt: string;
  createdAt: string;
};

/** New withdrawal address, as typed (POST /withdrawal-addresses). */
export type NewWithdrawalAddress = {
  label: string;
  asset: CryptoAsset;
  network: CryptoNetwork;
  address: string;
};

/** What POST /wallet/withdrawals and POST /withdrawal-addresses answer: the id to confirm with the SMS code. */
export type PendingConfirmation = { id: string };

/** The wallet while the Deposit screen watches for coins: the balance and the latest movements. */
export type WalletActivity = { summary: WalletSummary; latest: WalletTransaction[] };
