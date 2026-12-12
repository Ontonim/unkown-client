"use client";

import Link from "next/link";
import { brand } from "@/data/site";
import { useNow } from "@/hooks/shared/useNow";
import { cn } from "@/lib/utils/cn";
import { formatCents } from "@/lib/utils/format";
import { coinOn, networkName } from "@/lib/wallet/crypto";
import { formatRefCode } from "@/lib/wallet/deposit";
import type { CryptoAsset, CryptoNetwork, DepositRequest } from "@/types/wallet";
import type { useDepositRequest } from "@/hooks/wallet/useWallet";
import { ButtonLink, CopyButton, Field, FormError, Icon, Sheet, StickyActionBar, SubmitButton, errorProps, inputClass } from "@/components/ui";
import { AddressQr } from "./AddressQr";
import { AddressCheckHint, AddressText, CopyAddressButton } from "./DepositAddressText";

/** "9:07": what is left of the 10 minutes. */
function timeLeft(expiresAt: string, now: number | null): string | null {
  if (now === null) return null;
  const s = Math.max(0, Math.floor((Date.parse(expiresAt) - now) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Step 1 of a TRON or BEP-20 deposit: how much. One of our addresses comes after this, for 10 minutes. */
export function DepositAmountForm({
  asset,
  network,
  minDepositCents,
  currency,
  needCents,
  amountText,
  setAmountText,
  fieldError,
  error,
  pending,
  onSubmit,
  onBack,
}: {
  asset: CryptoAsset;
  network: CryptoNetwork;
  minDepositCents: number | null;
  currency: string;
  needCents?: number | null;
  amountText: string;
  setAmountText: (text: string) => void;
  fieldError: string | null;
  error: string | null;
  pending: boolean;
  onSubmit: (e: { preventDefault: () => void }) => void;
  onBack: () => void;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 className="text-xl font-semibold text-ink-900">How much {coinOn(asset, network)}?</h2>
        <button type="button" onClick={onBack} className="-mr-2 inline-flex h-11 items-center rounded-full px-2 text-sm font-semibold text-navy-700 underline-offset-4 hover:underline">
          Change
        </button>
      </div>
      <p className="text-sm text-ink-700">
        Enter what you&apos;ll send. We then show one of our addresses. Send exactly this amount within 10 minutes, then paste the transaction ID (TXID) and press Submit.
      </p>
      <Field
        id="deposit-amount"
        label="Amount"
        error={fieldError ?? undefined}
        hint={
          <>
            {minDepositCents !== null && <>Smallest deposit {formatCents(minDepositCents, currency)}. </>}
            {needCents ? <>You need {formatCents(needCents, currency)} more to invest.</> : null}
          </>
        }
      >
        <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-base text-ink-500" aria-hidden="true">
          $
        </span>
        <input
          id="deposit-amount"
          inputMode="decimal"
          autoComplete="off"
          placeholder="0.00"
          value={amountText}
          onChange={(e) => setAmountText(e.target.value)}
          className={cn(inputClass, "tabular pl-8 text-base")}
          {...errorProps("deposit-amount", fieldError ?? undefined)}
        />
      </Field>
      {error && <FormError>{error}</FormError>}
      <StickyActionBar>
        <SubmitButton busy={pending} busyLabel="Getting the address…">
          Show where to send
        </SubmitButton>
      </StickyActionBar>
    </form>
  );
}

/** What the request screen needs from `useDepositRequest`. */
type DepositActions = Pick<
  ReturnType<typeof useDepositRequest>,
  "error" | "cancelling" | "startOver" | "txText" | "setTxText" | "txError" | "checking" | "checkMessage" | "failure" | "dismissFailure" | "submit"
>;

/** "Contact the admin" with the reference, deposit and TXID filled in. */
const contactHref = (request: DepositRequest, txText: string) =>
  `mailto:${brand.supportEmail}?subject=${encodeURIComponent(`Deposit ${request.refCode ? formatRefCode(request.refCode) : request.id}`)}&body=${encodeURIComponent(
    `${request.refCode ? `Reference: ${formatRefCode(request.refCode)}\n` : ""}Deposit: ${request.id}\nNetwork: ${networkName(request.network)}\nAmount: ${request.exactAmount} ${request.asset}\nTXID: ${txText.trim() || request.txHash || "-"}\n`,
  )}`;

/** The deposit's reference: read out or pasted to the admin if anything goes wrong. */
function RefCode({ code, className }: { code: string | null; className?: string }) {
  if (!code) return null;
  return (
    <section aria-label="Your reference" className={cn("flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sand-200 px-5 py-4", className)}>
      <div>
        <p className="label-mono text-ink-400">Your reference</p>
        <p className="mt-1 font-mono text-lg font-semibold tracking-wide text-ink-900">{formatRefCode(code)}</p>
        <p className="mt-1 text-[13px] text-ink-500">If anything goes wrong, give this to the admin.</p>
      </div>
      <CopyButton value={code} label="Copy reference" />
    </section>
  );
}

/**
 * Step 2: one of our addresses and the amount, a 10-minute countdown, then
 * the TXID and Submit. Submit opens a "checking" dialog while the API looks
 * at the chain, then shows it added, or why not with a way to contact the
 * admin. A matching deposit is also added by itself (the screen asks every
 * 10 seconds), so Submit is the quick way, not the only way.
 */
export function DepositRequestView({
  request,
  currency,
  product,
  deposit,
}: {
  request: DepositRequest;
  currency: string;
  product?: string | null;
  deposit: DepositActions;
}) {
  const now = useNow(1_000);
  const coin = coinOn(request.asset, request.network);
  const left = timeLeft(request.expiresAt, now);
  const expired = request.status === "expired" || (request.status === "open" && now !== null && Date.parse(request.expiresAt) <= now);
  const { error, cancelling, startOver, txText, setTxText, txError, checking, checkMessage, failure, dismissFailure, submit } = deposit;

  if (request.status === "paid") {
    return (
      <div className="flex flex-col items-center px-2 py-10 text-center" role="status">
        <span className="flex size-14 items-center justify-center rounded-full bg-success-50 text-success-700">
          <Icon name="check" className="size-7" />
        </span>
        <h2 className="mt-4 text-xl font-semibold text-ink-900">Deposit received</h2>
        <p className="mt-1.5 max-w-sm text-[15px] text-ink-700">
          <span className="tabular font-semibold">{formatCents(request.exactCents, currency)}</span> is in your Available balance.
        </p>
        {request.explorerUrl && (
          <a href={request.explorerUrl} target="_blank" rel="noreferrer" className="mt-2 text-sm font-semibold text-navy-700 underline underline-offset-4">
            See it on the blockchain
          </a>
        )}
        <RefCode code={request.refCode} className="mt-5 w-full max-w-sm text-left" />
        <div className="mt-6 flex w-full max-w-sm flex-col gap-2">
          {product ? <ButtonLink href={`/app/products/${encodeURIComponent(product)}/invest`}>Back to invest</ButtonLink> : <ButtonLink href="/app/explore">Find a product</ButtonLink>}
          <ButtonLink href="/app/wallet" variant="secondary">
            Back to wallet
          </ButtonLink>
        </div>
      </div>
    );
  }

  const review = failure?.code === "needs_review";
  const dialog = (
    <Sheet
      open={checking || !!failure}
      onClose={checking ? () => undefined : dismissFailure}
      title={checking ? "Checking your deposit" : review ? "Sent to the admin to check" : "We couldn't add this deposit"}
    >
      {checking ? (
        <div className="flex flex-col items-center gap-4 py-6 text-center" role="status" aria-live="polite">
          <span className="size-10 animate-spin rounded-full border-4 border-ink-900/10 border-t-navy-900 motion-reduce:animate-none" aria-hidden="true" />
          <p className="text-[15px] text-ink-700">{checkMessage}</p>
          <p className="text-[13px] text-ink-500">This can take up to a few minutes. Keep this page open.</p>
        </div>
      ) : failure ? (
        <div className="space-y-4" role={review ? "status" : "alert"}>
          <p className="text-[15px] text-ink-700">{failure.message}</p>
          <RefCode code={request.refCode} />
          <div className="flex flex-col gap-2">
            <a href={contactHref(request, txText)} className="inline-flex h-12 items-center justify-center rounded-full bg-navy-900 px-6 text-[15px] font-semibold text-white hover:bg-navy-700">
              Contact the admin
            </a>
            <button type="button" onClick={dismissFailure} className="inline-flex h-12 items-center justify-center rounded-full px-6 text-[15px] font-semibold text-navy-700 hover:bg-sand-50">
              {review ? "Close" : "Check the TXID again"}
            </button>
          </div>
        </div>
      ) : null}
    </Sheet>
  );

  const txForm = (
    <form onSubmit={(e) => void submit(e)} className="space-y-3 rounded-2xl border border-sand-200 p-5" noValidate>
      <Field
        id="deposit-txid"
        label="Transaction ID (TXID)"
        error={txError ?? undefined}
        hint="After you send, your wallet or exchange shows the transaction ID (also called TXID or hash). Paste it here."
      >
        <input
          id="deposit-txid"
          autoComplete="off"
          spellCheck={false}
          placeholder={request.network === "BEP20" ? "0x…" : "64 letters and numbers"}
          value={txText}
          onChange={(e) => setTxText(e.target.value)}
          className={cn(inputClass, "font-mono text-sm")}
          {...errorProps("deposit-txid", txError ?? undefined)}
        />
      </Field>
      <SubmitButton busy={checking} busyLabel="Checking…">
        Submit
      </SubmitButton>
    </form>
  );

  if (expired) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-ink-900">The 10 minutes ran out</h2>
        <p className="text-sm text-ink-700">
          If you haven&apos;t sent anything, start a new deposit. If you sent <span className="tabular font-semibold">{request.exactAmount} {request.asset}</span> already, paste the
          TXID below and press Submit: if it was sent in time, it&apos;s still added.
        </p>
        <RefCode code={request.refCode} />
        {txForm}
        {error && <FormError>{error}</FormError>}
        <button type="button" onClick={() => void startOver()} className="inline-flex h-12 w-full items-center justify-center rounded-full border border-sand-200 px-6 text-[15px] font-semibold text-ink-900 hover:bg-sand-50">
          Start a new deposit
        </button>
        {dialog}
      </div>
    );
  }

  return (
    <div data-step="request" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 className="text-xl font-semibold text-ink-900">Send {coin}</h2>
        <button type="button" onClick={() => void startOver()} disabled={cancelling} className="-mr-2 inline-flex h-11 items-center rounded-full px-2 text-sm font-semibold text-navy-700 underline-offset-4 hover:underline disabled:opacity-60">
          {cancelling ? "Cancelling…" : "Different amount"}
        </button>
      </div>

      <div role="note" className="flex gap-3 rounded-xl border border-caution-700/20 bg-caution-50 px-4 py-3 text-sm text-caution-700">
        <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
        <p>
          Send <strong>exactly {request.exactAmount} {request.asset}</strong> on <strong>{networkName(request.network)}</strong>
          {left ? (
            <>
              {" "}within <strong className="tabular">{left}</strong>
            </>
          ) : null}
          . Another amount, coin or network can&apos;t be added by itself. If your exchange takes its fee from the amount, add the fee so exactly this arrives.
        </p>
      </div>

      <section aria-label="Amount to send" className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-sand-200 p-5">
        <div>
          <p className="label-mono text-ink-400">Amount</p>
          <p id="deposit-exact" className="mt-2 font-mono text-2xl font-semibold text-ink-900 tabular">
            {request.exactAmount} <span className="text-base text-ink-500">{request.asset}</span>
          </p>
          <CopyButton value={request.exactAmount} label="Copy amount" className="mt-3" />
        </div>
        {left && (
          <div className="text-right" aria-live="off">
            <p className="label-mono text-ink-400">Time left</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-ink-900 tabular">{left}</p>
          </div>
        )}
      </section>

      <section aria-label={`Our ${coin} address`} className="rounded-2xl border border-sand-200 p-5">
        <p className="label-mono text-ink-400">Send to this {request.asset} address</p>
        <div className="sm:flex sm:items-start sm:gap-6">
          <div className="min-w-0 flex-1">
            <AddressText id="deposit-address" value={request.address} className="mt-2" />
            <AddressCheckHint value={request.address} />
            <div className="mt-4">
              <CopyAddressButton value={request.address} targetId="deposit-address" label="Copy address" />
            </div>
          </div>
          <AddressQr value={request.address} label={`QR code for the ${coin} address`} className="mx-auto mt-5 block size-52 shrink-0 ring-1 ring-sand-200 sm:mx-0 sm:mt-2 sm:size-44" />
        </div>
      </section>

      <RefCode code={request.refCode} />
      {txForm}
      <p className="text-[13px] text-ink-500">
        Closed the page? It&apos;s still added by itself once the blockchain shows it. <Link href={contactHref(request, txText)} className="font-semibold text-navy-700 underline underline-offset-4">Contact the admin</Link> if it doesn&apos;t arrive.
      </p>
      {error && <FormError>{error}</FormError>}
      {dialog}
    </div>
  );
}
