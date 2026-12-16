import {
  matchesFilter,
  confirmationsText,
  formatStamp,
  formatWhen,
  isTransactionFilter,
  signedCents,
  statusLabel,
  TRANSACTION_FILTERS,
  transactionLabel,
} from "@/lib/wallet/format";

describe("wallet words", () => {
  it("names each transaction type", () => {
    expect(transactionLabel("deposit")).toBe("Deposit");
    expect(transactionLabel("invest_cancel")).toBe("Investment cancelled");
    expect(transactionLabel("network_fee")).toBe("Network fee");
    expect(transactionLabel("other")).toBe("Other");
  });

  it("calls a withdrawal on its way Processing, everything else Pending", () => {
    expect(statusLabel({ type: "withdrawal", status: "pending" })).toBe("Processing");
    expect(statusLabel({ type: "deposit", status: "pending" })).toBe("Pending");
    expect(statusLabel({ type: "deposit", status: "completed" })).toBe("Completed");
    expect(statusLabel({ type: "withdrawal", status: "failed" })).toBe("Failed");
    expect(statusLabel({ type: "payout", status: "reversed" })).toBe("Reversed");
  });

  it("knows the history filters", () => {
    expect(TRANSACTION_FILTERS.map((f) => f.id)).toEqual(["all", "deposit", "withdrawal", "invest", "payout"]);
    expect(isTransactionFilter("payout")).toBe(true);
    expect(isTransactionFilter("fees")).toBe(false);
  });

  it("signs money in and out, with a real minus sign", () => {
    expect(signedCents(100_000, "USD")).toBe("+$1,000.00");
    expect(signedCents(-101_990, "USD")).toBe("−$1,019.90");
    expect(signedCents(0, "USD")).toBe("$0.00");
  });

  it("counts confirmations, or waits when the provider doesn't count them", () => {
    expect(confirmationsText({ confirmations: 12, confirmationsRequired: 20 })).toBe("12 of 20 confirmations");
    expect(confirmationsText({ confirmations: 25, confirmationsRequired: 20 })).toBe("20 of 20 confirmations");
    expect(confirmationsText({ confirmations: null, confirmationsRequired: 20 })).toBe("Waiting for the blockchain");
    expect(confirmationsText({ confirmations: 3, confirmationsRequired: null })).toBe("Waiting for the blockchain");
  });
});

describe("formatWhen", () => {
  // Local times, so the test holds in any time zone.
  const now = new Date(2026, 10, 30, 10, 0);

  it("says today and tomorrow in words", () => {
    expect(formatWhen(new Date(2026, 10, 30, 15, 17).toISOString(), now)).toBe("3:17 pm today");
    expect(formatWhen(new Date(2026, 11, 1, 9, 5).toISOString(), now)).toBe("9:05 am tomorrow");
  });

  it("gives the date further out, with the year only when it differs", () => {
    expect(formatWhen(new Date(2026, 11, 14, 15, 17).toISOString(), now)).toBe("3:17 pm, Dec 14");
    expect(formatWhen(new Date(2027, 0, 3, 15, 17).toISOString(), now)).toBe("3:17 pm, Jan 3, 2027");
  });

  it("stamps when a transaction happened", () => {
    expect(formatStamp(new Date(2026, 10, 28, 15, 17).toISOString(), now)).toBe("Nov 28, 3:17 pm");
    expect(formatStamp(new Date(2025, 10, 28, 15, 17).toISOString(), now)).toBe("Nov 28, 2025, 3:17 pm");
  });

  it("uses the default clock when none is given", () => {
    expect(formatWhen(new Date().toISOString())).toMatch(/today$/);
    expect(formatStamp(new Date().toISOString())).toMatch(/\d/);
  });
});

describe("matchesFilter", () => {
  it("puts a fee with what it was taken from", () => {
    expect(matchesFilter({ type: "network_fee" }, "withdrawal")).toBe(true);
    expect(matchesFilter({ type: "transaction_fee" }, "payout")).toBe(true);
    expect(matchesFilter({ type: "invest_cancel" }, "invest")).toBe(true);
    expect(matchesFilter({ type: "deposit" }, "withdrawal")).toBe(false);
    expect(matchesFilter({ type: "other" }, "deposit")).toBe(false);
    expect(matchesFilter({ type: "other" }, "all")).toBe(true);
  });
});
