import type { CryptoAsset, CryptoNetwork, DepositOption, NewWithdrawalAddress } from "@/types/wallet";

/**
 * Coins and networks (docs/backend-docs/05-wallet.md). The backend decides
 * which pairs are open (GET /wallet/deposit-options); these are only the names
 * the app shows and the address format each network uses.
 */

export const ASSETS: readonly CryptoAsset[] = ["USDT", "USDC"];
export const NETWORKS: readonly CryptoNetwork[] = ["TRC20", "ERC20", "BEP20"];

export const isAsset = (v: unknown): v is CryptoAsset => typeof v === "string" && (ASSETS as readonly string[]).includes(v);
export const isNetwork = (v: unknown): v is CryptoNetwork => typeof v === "string" && (NETWORKS as readonly string[]).includes(v);

const networkNames: Record<CryptoNetwork, string> = {
  TRC20: "Tron (TRC-20)",
  ERC20: "Ethereum (ERC-20)",
  BEP20: "BNB Chain (BEP-20)",
};

/**
 * What sending on each network tends to cost, for choosing one. The fee is
 * the sender's wallet or exchange's, so it is described, never quoted.
 */
const sendFees: Record<CryptoNetwork, string> = {
  TRC20: "Usually a low fee to send",
  ERC20: "Usually a higher fee to send",
  BEP20: "Usually a low fee to send",
};
export const sendFeeHint = (network: string) => (isNetwork(network) ? sendFees[network] : null);

/** "Tron (TRC-20)"; a network the app doesn't know is shown as the code the API sent. */
export const networkName = (network: string) => (isNetwork(network) ? networkNames[network] : network);

/** "USDT on Tron (TRC-20)" */
export const coinOn = (asset: string, network: string) => `${asset} on ${networkName(network)}`;

const ADDRESS: Record<CryptoNetwork, RegExp> = {
  // Base58: no 0, O, I or l.
  TRC20: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
  ERC20: /^0x[0-9a-fA-F]{40}$/,
  BEP20: /^0x[0-9a-fA-F]{40}$/,
};

/**
 * Checks a withdrawal address as it is typed or pasted. Returns a message,
 * or null when it looks right. The backend checks it again (invalid_address).
 */
export function checkAddress(network: CryptoNetwork, address: string): string | null {
  const value = address.trim();
  if (!value) return "Enter the address of your wallet.";
  if (ADDRESS[network].test(value)) return null;
  return `This isn't a valid ${networkName(network)} address.`;
}

/** The new-address form's checks, run in the browser and again on the server. Empty when all is well. */
export function checkNewAddress(input: Partial<NewWithdrawalAddress> | null | undefined): Record<string, string> {
  const fields: Record<string, string> = {};
  const label = typeof input?.label === "string" ? input.label.trim() : "";
  if (!label) fields.label = "Give this address a name, for example My Trust Wallet.";
  else if (label.length > 40) fields.label = "Keep the name under 40 characters.";
  if (!isAsset(input?.asset)) fields.asset = "Choose a coin.";
  if (!isNetwork(input?.network)) fields.network = "Choose a network.";
  else {
    const problem = checkAddress(input.network, typeof input.address === "string" ? input.address : "");
    if (problem) fields.address = problem;
  }
  return fields;
}

/** The format hint under the address field. */
export const addressHint = (network: CryptoNetwork) =>
  network === "TRC20" ? "Starts with T and is 34 characters long." : "Starts with 0x followed by 40 letters and numbers.";

/** "TXYZ12…56mn": enough to recognise an address in a list. */
export const shortAddress = (address: string) =>
  address.length > 14 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;

/** The coins on offer, in the order the backend sent them, each once. */
export const assetsIn = (options: DepositOption[]) => [...new Set(options.map((o) => o.asset))];

/** The networks a coin is offered on, in the order the backend sent them. */
export const networksFor = (options: DepositOption[], asset: CryptoAsset) => options.filter((o) => o.asset === asset);
