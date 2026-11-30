import {
  addressHint,
  assetsIn,
  checkAddress,
  checkNewAddress,
  coinOn,
  isAsset,
  isNetwork,
  networkName,
  networksFor,
  shortAddress,
} from "@/lib/wallet/crypto";
import { makeDepositOption } from "@/test/factories";

const TRON = "TXYZ1234abcd5678efgh9112ijkm3456mn";
const EVM = "0x52908400098527886E0F7030069857D2E4169EE7";

describe("coins and networks", () => {
  it("knows the coins and networks the platform takes", () => {
    expect(isAsset("USDT")).toBe(true);
    expect(isAsset("BTC")).toBe(false);
    expect(isNetwork("BEP20")).toBe(true);
    expect(isNetwork("SOL")).toBe(false);
    expect(isNetwork(3)).toBe(false);
  });

  it("names networks, and shows an unknown one as sent", () => {
    expect(networkName("TRC20")).toBe("Tron (TRC-20)");
    expect(networkName("ERC20")).toBe("Ethereum (ERC-20)");
    expect(networkName("SOL")).toBe("SOL");
    expect(coinOn("USDC", "BEP20")).toBe("USDC on BNB Chain (BEP-20)");
  });

  it("lists coins once each and the networks for a coin, in the backend's order", () => {
    const options = [
      makeDepositOption({ asset: "USDT", network: "TRC20" }),
      makeDepositOption({ asset: "USDC", network: "ERC20" }),
      makeDepositOption({ asset: "USDT", network: "BEP20" }),
    ];
    expect(assetsIn(options)).toEqual(["USDT", "USDC"]);
    expect(networksFor(options, "USDT").map((o) => o.network)).toEqual(["TRC20", "BEP20"]);
  });

  it("shortens long addresses only", () => {
    expect(shortAddress(TRON)).toBe("TXYZ12…56mn");
    expect(shortAddress("short")).toBe("short");
  });
});

describe("checkAddress", () => {
  it("accepts a Tron address on TRC-20 and an 0x address on ERC-20 and BEP-20", () => {
    expect(checkAddress("TRC20", ` ${TRON} `)).toBeNull();
    expect(checkAddress("ERC20", EVM)).toBeNull();
    expect(checkAddress("BEP20", EVM.toLowerCase())).toBeNull();
  });

  it("names the network an address doesn't fit", () => {
    expect(checkAddress("TRC20", EVM)).toBe("This isn't a valid Tron (TRC-20) address.");
    expect(checkAddress("ERC20", TRON)).toBe("This isn't a valid Ethereum (ERC-20) address.");
    expect(checkAddress("TRC20", `${TRON.slice(0, -1)}0`)).toMatch(/isn't/);
    expect(checkAddress("BEP20", "0x123")).toMatch(/BNB Chain/);
  });

  it("asks for an address when it is empty", () => {
    expect(checkAddress("TRC20", "  ")).toBe("Enter the address of your wallet.");
  });

  it("gives a format hint per network", () => {
    expect(addressHint("TRC20")).toMatch(/Starts with T/);
    expect(addressHint("ERC20")).toMatch(/0x/);
  });
});

describe("checkNewAddress", () => {
  it("passes a complete address", () => {
    expect(checkNewAddress({ label: "My Trust Wallet", asset: "USDT", network: "TRC20", address: TRON })).toEqual({});
  });

  it("names every missing or wrong field", () => {
    expect(checkNewAddress(null)).toEqual({
      label: expect.any(String),
      asset: "Choose a coin.",
      network: "Choose a network.",
    });
    expect(checkNewAddress({ label: "x".repeat(41), asset: "USDT", network: "ERC20", address: TRON })).toEqual({
      label: "Keep the name under 40 characters.",
      address: "This isn't a valid Ethereum (ERC-20) address.",
    });
    expect(checkNewAddress({ label: "A", asset: "USDT", network: "TRC20", address: 5 as never })).toEqual({
      address: "Enter the address of your wallet.",
    });
  });
});
