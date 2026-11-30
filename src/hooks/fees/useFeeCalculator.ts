"use client";

import { useState } from "react";
import { calculatePayout } from "@/lib/fees/payout";

/** The fee calculator's three sliders and what they work out to (illustration only). */
export function useFeeCalculator(initial = { amount: 10_000, annualReturn: 14, years: 3 }) {
  const [amount, setAmount] = useState(initial.amount);
  const [annualReturn, setAnnualReturn] = useState(initial.annualReturn);
  const [years, setYears] = useState(initial.years);

  const result = calculatePayout(amount, annualReturn, years);
  const total = Math.max(amount, result.payout + result.fee);

  return {
    amount,
    setAmount,
    annualReturn,
    setAnnualReturn,
    years,
    setYears,
    result,
    isLoss: result.gain < 0,
    /** Widths of the bar's three parts, in percent. */
    shares: {
      principal: (Math.min(amount, result.payout) / total) * 100,
      gain: (Math.max(result.gain - result.fee, 0) / total) * 100,
      fee: (result.fee / total) * 100,
    },
  };
}
