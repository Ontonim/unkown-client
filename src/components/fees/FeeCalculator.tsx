"use client";

import { useId } from "react";
import { useFeeCalculator } from "@/hooks/fees/useFeeCalculator";
import { currency, payoutFeePercent, withdrawalFeePercent } from "@/data/site";
import { formatCents, formatMoney } from "@/lib/utils/format";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

const AMOUNT = { min: 250, max: 100_000, step: 250 };
const RETURN = { min: -20, max: 30, step: 1 };
const YEARS = { min: 1, max: 7, step: 1 };

const fill = (value: number, { min, max }: { min: number; max: number }) => `${((value - min) / (max - min)) * 100}%`;

/** Of $100 of profit: what reaches the wallet, and what reaches the investor if they withdraw it. */
const keptInWallet = 100 - payoutFeePercent;
const keptWithdrawn = keptInWallet * (1 - withdrawalFeePercent / 100);
const dollars = (value: number) => formatCents(Math.floor(value * 100), currency.code);

/**
 * Illustrative only: compounds a hypothetical annual return and shows what the
 * platform would keep. Returns can go negative to show that a loss carries no fee.
 */
export function FeeCalculator() {
  const id = useId();
  const { amount, setAmount, annualReturn, setAnnualReturn, years, setYears, result, isLoss, shares } = useFeeCalculator();
  const { principal: principalShare, gain: gainShare, fee: feeShare } = shares;

  return (
    <div className="grid overflow-hidden rounded-3xl border border-sand-200 bg-surface shadow-lift lg:grid-cols-2">
      <form className="space-y-8 p-6 sm:p-10" onSubmit={(e) => e.preventDefault()} aria-label="Fee calculator inputs">
        <div>
          <p className="text-lg font-semibold text-ink-900">Estimate your payout</p>
          <p className="mt-1 text-sm text-ink-500">Move the sliders to see exactly what we would keep.</p>
        </div>
        <Slider
          id={`${id}-amount`}
          label="Amount invested"
          value={amount}
          display={formatMoney(amount)}
          range={AMOUNT}
          onChange={setAmount}
          scale={[formatMoney(AMOUNT.min), formatMoney(AMOUNT.max)]}
        />
        <Slider
          id={`${id}-return`}
          label="Hypothetical annual return"
          value={annualReturn}
          display={`${annualReturn > 0 ? "+" : ""}${annualReturn}%`}
          range={RETURN}
          onChange={setAnnualReturn}
          scale={[`${RETURN.min}%`, `+${RETURN.max}%`]}
          tone={annualReturn < 0 ? "loss" : "gain"}
        />
        <Slider
          id={`${id}-years`}
          label="Holding period"
          value={years}
          display={`${years} ${years === 1 ? "year" : "years"}`}
          range={YEARS}
          onChange={setYears}
          scale={[`${YEARS.min} yr`, `${YEARS.max} yrs`]}
        />
        <p className="flex gap-2.5 text-xs leading-relaxed text-ink-500">
          <Icon name="alert" className="mt-px size-4 shrink-0 text-caution-700" />
          Illustration only. Returns are hypothetical and not a forecast for any listing. Drag the return below zero to
          see what happens to our fee on a loss.
        </p>
      </form>

      <div
        className="flex flex-col justify-between gap-8 border-t border-sand-200 bg-navy-50/60 p-6 sm:p-10 lg:border-t-0 lg:border-l"
        aria-live="polite"
      >
        <div>
          <p className="text-sm font-medium text-ink-500">In your wallet after payout</p>
          <p className="mt-2 display text-5xl text-navy-900 tabular sm:text-5xl">
            {formatMoney(result.payout)}
          </p>
          <div className="mt-6 flex h-3 overflow-hidden rounded-full bg-sand-200" aria-hidden="true">
            <div className="h-full bg-navy-300 transition-all duration-300" style={{ width: `${principalShare}%` }} />
            <div className="h-full bg-success-500 transition-all duration-300" style={{ width: `${gainShare}%` }} />
            <div className="h-full bg-green-500 transition-all duration-300" style={{ width: `${feeShare}%` }} />
          </div>
        </div>

        <dl className="space-y-4 text-sm">
          <Line swatch="bg-navy-300" label="Your original investment" value={formatMoney(amount)} />
          <Line
            swatch={isLoss ? "bg-danger-700" : "bg-success-500"}
            label={isLoss ? "Loss" : "Profit before fee"}
            value={`${isLoss ? "−" : "+"}${formatMoney(Math.abs(result.gain))}`}
            valueClass={isLoss ? "text-danger-700" : "text-success-700"}
          />
          <Line
            swatch="bg-green-500"
            label={`Fee at payout (${payoutFeePercent}% of profit)`}
            value={result.fee > 0 ? `−${formatMoney(result.fee)}` : formatMoney(0)}
            valueClass="text-green-700"
          />
          <Line
            className="border-t border-sand-200 pt-4"
            swatch="bg-green-300"
            label={`Fee if you withdraw it all (${withdrawalFeePercent}% of profit)`}
            value={result.withdrawalFee > 0 ? `−${formatMoney(result.withdrawalFee)}` : formatMoney(0)}
            valueClass="text-green-700"
          />
          <Line swatch="bg-navy-900" label="Reaches you, before the network fee" value={formatMoney(result.withdrawn)} />
        </dl>

        <p
          className={cn(
            "flex gap-2.5 rounded-xl px-4 py-3 text-sm leading-relaxed",
            isLoss ? "bg-success-50 text-success-700" : "bg-surface text-ink-700 ring-1 ring-sand-200",
          )}
        >
          <Icon name={isLoss ? "shield" : "coins"} className="mt-0.5 size-4 shrink-0" />
          {isLoss
            ? "This investment lost money, so both our fees are zero. We only earn when you do."
            : `Of every ${formatMoney(100)} of profit, ${dollars(keptInWallet)} reaches your wallet, and ${dollars(keptWithdrawn)} reaches you if you withdraw it.`}
        </p>
      </div>
    </div>
  );
}

function Slider({
  id,
  label,
  value,
  display,
  range,
  onChange,
  scale,
  tone = "neutral",
}: {
  id: string;
  label: string;
  value: number;
  display: string;
  range: { min: number; max: number; step: number };
  onChange: (value: number) => void;
  scale: [string, string];
  tone?: "neutral" | "gain" | "loss";
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-sm font-medium text-ink-700">
          {label}
        </label>
        <output
          htmlFor={id}
          className={cn(
            "text-lg font-semibold tabular",
            tone === "loss" ? "text-danger-700" : tone === "gain" ? "text-success-700" : "text-ink-900",
          )}
        >
          {display}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={range.min}
        max={range.max}
        step={range.step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-valuetext={display}
        className="range-navy mt-4 w-full"
        style={{ ["--fill" as string]: fill(value, range) }}
      />
      <div className="mt-2 flex justify-between text-[11px] text-ink-500 tabular" aria-hidden="true">
        <span>{scale[0]}</span>
        <span>{scale[1]}</span>
      </div>
    </div>
  );
}

function Line({
  swatch,
  label,
  value,
  valueClass = "text-ink-900",
  className,
}: {
  swatch: string;
  label: string;
  value: string;
  valueClass?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-4", className)}>
      <dt className="flex items-center gap-2.5 text-ink-700">
        <span className={cn("size-2.5 shrink-0 rounded-sm", swatch)} aria-hidden="true" />
        {label}
      </dt>
      <dd className={cn("font-semibold whitespace-nowrap tabular", valueClass)}>{value}</dd>
    </div>
  );
}
