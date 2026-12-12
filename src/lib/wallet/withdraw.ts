import { formatWhen } from "@/lib/wallet/format";
import type { DepositOption, WithdrawalAddress, WithdrawalQuote } from "@/types/wallet";

/** Withdraw (flow F9) and withdrawal addresses (flow F10) in docs/investor-app-plan.md. */

export const WITHDRAW_PATH = "/app/wallet/withdraw";
export const ADDRESSES_PATH = "/app/wallet/addresses";
export const NEW_ADDRESS_PATH = "/app/wallet/addresses/new";

/** Where the new-address form goes back to: the Withdraw screen, or the list of addresses. */
export const newAddressHref = (from: "withdraw" | "addresses") => (from === "withdraw" ? `${NEW_ADDRESS_PATH}?from=withdraw` : NEW_ADDRESS_PATH);

export type AddressUse = { usable: true; minCents: number } | { usable: false; reason: string };

/**
 * Whether money can go to a saved address now: it must have finished its
 * cooling-off (if the rules set one), and withdrawals must be open for its coin and network.
 */
export function addressUse(address: WithdrawalAddress, options: DepositOption[], now = new Date()): AddressUse {
  if (address.status !== "ready") return { usable: false, reason: `Ready from ${formatWhen(address.readyAt, now)}` };
  const option = options.find((o) => o.asset === address.asset && o.network === address.network);
  if (!option || !option.withdrawalsOpen) return { usable: false, reason: "Withdrawals on this network are paused" };
  return { usable: true, minCents: option.minWithdrawalCents };
}

/** True once the quote's price has run out; the screen asks for a new one before sending. */
export const quoteExpired = (quote: Pick<WithdrawalQuote, "expiresAt">, now = Date.now()) => Date.parse(quote.expiresAt) <= now;
