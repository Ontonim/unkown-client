import { appNav, appTitleFor, isAppNavActive, showsKycBanner, showsTabBar, signInPathFor } from "@/lib/navigation/app";

describe("isAppNavActive", () => {
  it("marks Home only on /app itself", () => {
    expect(isAppNavActive("/app", "/app")).toBe(true);
    expect(isAppNavActive("/app/wallet", "/app")).toBe(false);
  });

  it("marks a tab on its own page and its sub-pages", () => {
    expect(isAppNavActive("/app/wallet", "/app/wallet")).toBe(true);
    expect(isAppNavActive("/app/wallet/deposit", "/app/wallet")).toBe(true);
    expect(isAppNavActive("/app/walletx", "/app/wallet")).toBe(false);
  });

  it("marks nothing while the path is unknown", () => {
    expect(isAppNavActive(null, "/app")).toBe(false);
  });

  it("has the five tabs in order", () => {
    expect(appNav.map((i) => i.label)).toEqual(["Home", "Explore", "Portfolio", "Wallet", "Account"]);
  });
});

describe("appTitleFor", () => {
  it.each([
    [null, "Home"],
    ["/app", "Home"],
    ["/app/explore", "Explore"],
    ["/app/products/tea-co", "Product"],
    ["/app/products/tea-co/invest", "Invest"],
    ["/app/portfolio", "Portfolio"],
    ["/app/portfolio/inv_8f2c", "Investment"],
    ["/app/wallet", "Wallet"],
    ["/app/wallet/withdraw", "Withdraw"],
    ["/app/wallet/deposit", "Deposit"],
    ["/app/wallet/history/txn_1", "History"],
    ["/app/wallet/addresses/new", "Addresses"],
    ["/app/account/security", "Security"],
    ["/app/account/statements", "Statements"],
    ["/app/account/help", "Help"],
    ["/app/account/notifications", "Emails"],
    ["/app/account", "Account"],
    ["/app/account/identity/selfie", "Identity"],
    ["/app/unknown", "Home"],
  ])("titles %p as %p", (path, title) => {
    expect(appTitleFor(path)).toBe(title);
  });
});

describe("signInPathFor", () => {
  it("remembers the page and its query", () => {
    expect(signInPathFor("/app/wallet", "?tab=all")).toBe("/login?redirect=%2Fapp%2Fwallet%3Ftab%3Dall");
  });

  it("refuses a path that would leave the site", () => {
    expect(signInPathFor("//evil.example")).toBe("/login?redirect=%2Fapp");
  });
});

describe("showsTabBar", () => {
  it("hides the tabs in the identity check, where the screen's own button takes the bottom", () => {
    expect(showsTabBar("/app/account/identity/personal")).toBe(false);
    expect(showsTabBar("/app/account/identity")).toBe(false);
    expect(showsTabBar("/app/account/identityx")).toBe(true);
    expect(showsTabBar("/app/products/tea")).toBe(false);
    expect(showsTabBar("/app/companies/tea-co")).toBe(false);
    expect(showsTabBar("/app/wallet")).toBe(true);
    expect(showsTabBar("/app/wallet/history")).toBe(true);
    expect(showsTabBar("/app/wallet/addresses")).toBe(true);
    expect(showsTabBar("/app/wallet/deposit")).toBe(false);
    expect(showsTabBar("/app/wallet/withdraw")).toBe(false);
    expect(showsTabBar("/app/wallet/addresses/new")).toBe(false);
    expect(showsTabBar(null)).toBe(true);
  });
});

describe("showsKycBanner", () => {
  it("hides the banner inside the identity check and on Home", () => {
    expect(showsKycBanner("/app/account/identity")).toBe(false);
    expect(showsKycBanner("/app/account/identity/review")).toBe(false);
    expect(showsKycBanner("/app")).toBe(false);
    expect(showsKycBanner("/app/explore")).toBe(true);
    expect(showsKycBanner(null)).toBe(true);
  });
});
