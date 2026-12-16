"use client";

import Link from "next/link";
import { withdrawalFeePercent } from "@/data/site";
import { useWithdrawFlow } from "@/hooks/wallet/useWalletScreens";
import { formatCents, formatShortDate } from "@/lib/utils/format";
import { coinOn, networkName, shortAddress } from "@/lib/wallet/crypto";
import { formatWhen } from "@/lib/wallet/format";
import { addressUse, newAddressHref } from "@/lib/wallet/withdraw";
import type { DepositOption, WalletSummary, WithdrawalAddress } from "@/types/wallet";
import { ButtonLink, ChoiceCard, errorProps, Field, FormError, Icon, inputClass, Sheet, StickyActionBar, SubmitButton } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { SmsCodeStep } from "./SmsCodeStep";
import { transactionHref } from "./TransactionRow";

/**
 * Withdraw (flow F9): where to and how much, then "Check and confirm" in a
 * sheet with every fee and the full address, then the SMS code. Money goes only to an address the investor saved
 * and confirmed with a code.
 */
export function WithdrawFlow({ summary, addresses, options }: { summary: WalletSummary; addresses: WithdrawalAddress[]; options: DepositOption[] }) {
  const money = (cents: number) => formatCents(cents, summary.currency);
  const {
    stage,
    address,
    addressId,
    pickAddress,
    amountText,
    setAmountText,
    withdrawAll,
    minCents,
    fields,
    error,
    quoting,
    requesting,
    confirming,
    review,
    withdraw,
    submitCode,
    backToAmount,
    backToReview,
  } = useWithdrawFlow(summary, addresses, options);
  const lockedCents = summary.lockedLowRiskCents + summary.inHighRiskCents;

  /* ---------------------------------------------------------------- done */
  if (stage.name === "done") {
    const { tx } = stage;
    return (
      <div className="flex flex-col items-center px-2 py-10 text-center" role="status">
        <span className="flex size-14 items-center justify-center rounded-full bg-success-50 text-success-700">
          <Icon name="check" className="size-7" />
        </span>
        <h2 className="mt-4 text-xl font-semibold text-ink-900">Withdrawal requested</h2>
        <p className="mt-1.5 max-w-sm text-[15px] text-ink-700">
          We&apos;re sending it now. It usually arrives within an hour. We&apos;ll let you know when it&apos;s on the blockchain.
        </p>
        <div className="mt-6 flex w-full max-w-sm flex-col gap-2">
          <ButtonLink href={transactionHref(tx.id)}>See the withdrawal</ButtonLink>
          <ButtonLink href="/app/wallet" variant="secondary">
            Back to wallet
          </ButtonLink>
        </div>
      </div>
    );
  }

  /* ---------------------------------------------------------------- code */
  if (stage.name === "code") {
    const { quote, withdrawalId } = stage;
    return (
      <SmsCodeStep
        id="withdraw-code"
        what="this withdrawal"
        submitLabel={`Withdraw ${money(quote.amountCents)}`}
        busy={confirming}
        error={error}
        onSubmit={(code) => void submitCode(code, withdrawalId)}
        onBack={() => backToReview(quote)}
      />
    );
  }

  /* -------------------------------------------------------------- review */
  // A sheet over the amount form, so what was typed stays in view behind it. Closing it goes back to the amount.
  const quote = stage.name === "review" ? stage.quote : null;
  const line = (label: string, value: string, strong = false) => (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className={cn("text-sm", strong ? "font-semibold text-ink-900" : "text-ink-500")}>{label}</dt>
      <dd className={cn("tabular text-right text-sm", strong ? "text-base font-semibold text-ink-900" : "font-medium text-ink-900")}>{value}</dd>
    </div>
  );
  const busy = requesting || quoting;
  const reviewSheet = (
    <Sheet
      open={quote !== null}
      onClose={backToAmount}
      title="Check and confirm"
      footer={
        quote && (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => void withdraw(quote)}
              disabled={busy}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-navy-900 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-navy-700 disabled:cursor-wait disabled:opacity-80"
            >
              {busy ? "Please wait…" : `Withdraw ${money(quote.amountCents)}`}
            </button>
            <button
              type="button"
              onClick={backToAmount}
              className="inline-flex h-12 w-full items-center justify-center rounded-full border border-ink-900/20 px-6 text-[15px] font-semibold text-ink-900 hover:border-ink-900"
            >
              Change amount
            </button>
          </div>
        )
      }
    >
      {quote && (
        <div className="space-y-4">
          <p className="flex items-start gap-2 rounded-xl bg-caution-50 px-3.5 py-3 text-sm text-ink-900">
            <Icon name="alert" className="mt-0.5 size-4 shrink-0 text-caution-700" />
            Money sent to a wrong address can&apos;t be returned. Check the address before you confirm.
          </p>
          {error && <FormError>{error}</FormError>}
          <dl className="divide-y divide-sand-200 border-y border-sand-200">
            {line("Amount", money(quote.amountCents))}
            {quote.profitPartCents > 0 && line("Profit part", money(quote.profitPartCents))}
            {quote.feeCents > 0
              ? line(`Fee, ${withdrawalFeePercent}% of profit`, `−${money(quote.feeCents)}`)
              : line("Fee", `${money(0)}. You only pay on profit`)}
            {quote.networkFeeCents > 0 ? line("Network fee", `−${money(quote.networkFeeCents)}`) : line("Network fee", money(0))}
            {line("You'll receive", `${(quote.receiveCents / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })} ${quote.asset}`, true)}
            {line("Network", networkName(quote.network))}
            <div className="py-3">
              <dt className="text-sm text-ink-500">Your address{address ? `, ${address.label}` : ""}</dt>
              <dd className="mt-1 font-mono text-[13px] leading-relaxed break-all text-ink-900">{address?.address ?? "Your saved address"}</dd>
            </div>
          </dl>
          <p className="text-sm text-ink-500">
            Usually arrives by {formatWhen(quote.arrivesBy)}. Next, we&apos;ll text you a code to confirm it&apos;s you.
          </p>
        </div>
      )}
    </Sheet>
  );

  /* -------------------------------------------------------------- amount */
  return (
    <form onSubmit={review} noValidate className="space-y-6">
      {error && !quote && <FormError>{error}</FormError>}

      <fieldset aria-describedby={fields.addressId ? "withdraw-address-error" : undefined}>
        <legend className="text-[13px] font-medium text-ink-900">Send to</legend>
        <div className="mt-2 space-y-2">
          {addresses.map((a) => {
            const u = addressUse(a, options);
            const on = a.id === addressId;
            return (
              <ChoiceCard
                key={a.id}
                name="withdraw-address"
                checked={on}
                disabled={!u.usable}
                onChange={() => pickAddress(a.id)}
                title={<span className="block truncate">{a.label}</span>}
                detail={
                  <span className="block truncate">
                    {coinOn(a.asset, a.network)} · <span className="tabular">{shortAddress(a.address)}</span>
                  </span>
                }
              >
                {!u.usable && (
                  <span className="mt-0.5 block text-xs font-medium text-caution-700" suppressHydrationWarning>
                    {u.reason}
                  </span>
                )}
              </ChoiceCard>
            );
          })}
        </div>
        {fields.addressId && (
          <p id="withdraw-address-error" className="mt-2 text-[13px] font-medium text-danger-700">
            {fields.addressId}
          </p>
        )}
        <Link href={newAddressHref("withdraw")} className="mt-3 inline-flex h-11 items-center gap-1.5 text-sm font-semibold text-navy-700 underline-offset-4 hover:underline">
          <Icon name="plus" className="size-4" />
          Add a withdrawal address
        </Link>
      </fieldset>

      <Field
        id="withdraw-amount"
        label="Amount"
        error={fields.amount}
        aside={
          <button
            type="button"
            onClick={withdrawAll}
            disabled={summary.availableCents <= 0}
            className="-my-2 h-11 px-1 text-[13px] font-semibold text-navy-700 underline-offset-4 hover:underline disabled:text-ink-400"
          >
            Withdraw all
          </button>
        }
        hint={
          <>
            Available <span className="tabular font-medium text-ink-900">{money(summary.availableCents)}</span>
            {minCents > 0 && <> · smallest withdrawal {money(minCents)}</>}
          </>
        }
      >
        <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-base text-ink-500" aria-hidden="true">
          $
        </span>
        <input
          id="withdraw-amount"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={amountText}
          onChange={(e) => setAmountText(e.target.value)}
          className={cn(inputClass, "tabular pl-8 text-base")}
          {...errorProps("withdraw-amount", fields.amount)}
        />
      </Field>

      {lockedCents > 0 && (
        <p className="rounded-xl bg-sand-50 px-4 py-3 text-sm text-ink-700">
          <span className="tabular font-medium">{money(lockedCents)}</span> is in investments
          {summary.nextUnlockAt ? <> (next unlock {formatShortDate(summary.nextUnlockAt)})</> : null}. You can withdraw{" "}
          <span className="tabular font-medium">{money(summary.availableCents)}</span> now.
        </p>
      )}
      {summary.unwithdrawnProfitCents > 0 && (
        <p className="text-sm text-ink-500">
          Withdrawals take profit first. The fee is {withdrawalFeePercent}% of the profit part only; the review shows the exact amount.
        </p>
      )}

      <StickyActionBar>
        <SubmitButton busy={quoting} busyLabel="Working out fees…">
          Review withdrawal
        </SubmitButton>
      </StickyActionBar>
      {reviewSheet}
    </form>
  );
}
