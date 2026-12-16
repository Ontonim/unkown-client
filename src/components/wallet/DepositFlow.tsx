"use client";

import Link from "next/link";
import { useRef } from "react";
import { useSearchParams } from "next/navigation";
import { brand } from "@/data/site";
import { useNow } from "@/hooks/shared/useNow";
import { useDepositRequest, useWalletActivity } from "@/hooks/wallet/useWallet";
import { useDepositFlow } from "@/hooks/wallet/useWalletScreens";
import { formatCents } from "@/lib/utils/format";
import { assetsIn, coinOn, networkName, networksFor, sendFeeHint } from "@/lib/wallet/crypto";
import { NOTHING_ARRIVED_AFTER_MS, depositHref, depositUpdates, sharedMinimum, type DepositQuery } from "@/lib/wallet/deposit";
import { confirmationsText } from "@/lib/wallet/format";
import type { DepositAddress, DepositOption } from "@/types/wallet";
import { ButtonLink, ChoiceCard, CopyButton, EmptyState, FormError, Icon, StickyActionBar } from "@/components/ui";
import { AddressQr } from "./AddressQr";
import { AddressCheckHint, AddressText, CopyAddressButton } from "./DepositAddressText";
import { DepositAmountForm, DepositRequestView } from "./DepositRequestView";

/** A whole number of coins with cents only when needed: "10 USDT", "350.50 USDT". */
const coins = (cents: number, asset: string) =>
  `${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })} ${asset}`;

const legendClass = "text-[15px] font-semibold text-ink-900";
const helpClass = "mt-1 text-[13px] text-ink-500 sm:text-xs";

/**
 * Deposit (flow F6): pick the coin and network, then the investor's own
 * address with Copy and a warning about the network. The network is never
 * picked for them. The address step is in the URL (?asset=&network=), so the
 * browser's Back returns to the choice. While the address is on screen, the
 * balance and latest movements refresh every 15 seconds, so the deposit
 * shows as on its way and then received.
 */
export function DepositFlow({ currency, options, query }: { currency: string; options: DepositOption[]; query: DepositQuery }) {
  const { paused, asset, network, option, address, shownAt, error, pending, needsAmount, pickAsset, pickNetwork, showAddress, changeCoin } = useDepositFlow(options, query);
  // USDT on TRON or BEP-20: a token, the amount, our address for 10 minutes, then the TXID (37a to 37c)
  const chain = useDepositRequest(options.some((o) => o.asset === "USDT" && (o.network === "TRC20" || o.network === "BEP20") && o.depositsOpen));
  const params = useSearchParams();
  // True once this screen added the address step to the history, so "Change" can go back to it.
  const pushed = useRef(false);
  const base: DepositQuery = { needCents: query.needCents, product: query.product };

  if (paused || !asset) {
    return (
      <EmptyState icon="clock" title="Deposits are paused" action={<ButtonLink href="/app/wallet" variant="secondary">Back to wallet</ButtonLink>}>
        We&apos;ve paused deposits for a short while. Your money is safe. Please try again later.
      </EmptyState>
    );
  }

  if (chain.request) {
    return <DepositRequestView request={chain.request} currency={currency} product={query.product} deposit={chain} />;
  }

  if (needsAmount && asset && network) {
    return (
      <DepositAmountForm
        asset={asset}
        network={network}
        minDepositCents={option?.minDepositCents ?? null}
        currency={currency}
        needCents={query.needCents}
        amountText={chain.amountText}
        setAmountText={chain.setAmountText}
        fieldError={chain.fieldError}
        error={chain.error}
        pending={chain.pending}
        onSubmit={(e) => void chain.create(network, e)}
        onBack={changeCoin}
      />
    );
  }

  async function onShow() {
    if (!asset || !network) return;
    const shown = await showAddress();
    // TRON / BEP-20: the secret token now, the amount on the next screen
    if (shown === "amount") {
      void chain.begin(network);
      return;
    }
    if (!shown) return;
    // Opened on this pair's URL (a reload): it is already in the history.
    if (params.get("asset") === asset && params.get("network") === network) return;
    window.history.pushState(null, "", depositHref({ ...base, asset, network }));
    pushed.current = true;
  }

  function onChange() {
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    } else {
      window.history.replaceState(null, "", depositHref(base));
    }
    changeCoin();
  }

  // The address shows only while the URL names it: Back (which drops ?network) returns to the choice.
  if (address && shownAt && params.get("asset") === address.asset && params.get("network") === address.network) {
    return <DepositAddressView address={address} option={option} currency={currency} query={query} shownAt={shownAt} onChange={onChange} />;
  }

  const minimum = sharedMinimum(options, asset);

  return (
    <div className="space-y-6">
      {query.needCents && (
        <p className="rounded-xl bg-sand-50 px-4 py-3 text-sm text-ink-700">
          You need <span className="tabular font-semibold">{formatCents(query.needCents, currency)}</span> more to invest. Deposit at least that much.
        </p>
      )}

      <fieldset>
        <legend className={legendClass}>Coin</legend>
        <p className={helpClass}>1 coin adds $1.00 to your balance.</p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {assetsIn(options).map((a) => {
            const open = networksFor(options, a).some((o) => o.depositsOpen);
            return (
              <ChoiceCard
                key={a}
                name="deposit-asset"
                checked={asset === a}
                disabled={!open}
                onChange={() => pickAsset(a)}
                title={a}
                detail={a === "USDT" ? "Tether" : "USD Coin"}
                aside={open ? undefined : "Paused"}
              />
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className={legendClass}>Network</legend>
        <p className={helpClass}>
          Pick the one your wallet or exchange will send on. Sending on another network can lose the coins.
          {minimum !== null && <> Smallest deposit: {coins(minimum, asset)}.</>}
        </p>
        <div className="mt-3 space-y-2">
          {networksFor(options, asset).map((o) => {
            const fee = sendFeeHint(o.network);
            return (
              <ChoiceCard
                key={o.network}
                name="deposit-network"
                checked={network === o.network}
                disabled={!o.depositsOpen}
                onChange={() => pickNetwork(o.network)}
                title={networkName(o.network)}
                detail={[
                  `Arrives in about ${o.typicalMinutes} minute${o.typicalMinutes === 1 ? "" : "s"}`,
                  fee,
                  minimum === null && `smallest deposit ${coins(o.minDepositCents, o.asset)}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                aside={o.depositsOpen ? undefined : "Paused"}
              />
            );
          })}
        </div>
        <p className={helpClass}>The fee to send is your wallet or exchange&apos;s, not {brand.name}&apos;s.</p>
      </fieldset>

      {error && <FormError>{error}</FormError>}

      <StickyActionBar>
        <button
          type="button"
          onClick={onShow}
          disabled={pending || !option?.depositsOpen}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-navy-900 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-navy-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Getting your address…" : network ? `Show my ${asset} address` : "Pick a network"}
        </button>
      </StickyActionBar>
    </div>
  );
}

function DepositAddressView({
  address,
  option,
  currency,
  query,
  shownAt,
  onChange,
}: {
  address: DepositAddress;
  option: DepositOption | undefined;
  currency: string;
  query: DepositQuery;
  shownAt: string;
  onChange: () => void;
}) {
  const activity = useWalletActivity(true);
  const now = useNow(60_000);
  const { onTheWay, received } = activity ? depositUpdates(activity.latest, shownAt) : { onTheWay: [], received: [] };
  const coin = coinOn(address.asset, address.network);
  const waitedTooLong = now !== null && now - Date.parse(shownAt) > NOTHING_ARRIVED_AFTER_MS && onTheWay.length === 0 && received.length === 0;
  const money = (cents: number) => formatCents(cents, currency);

  if (received.length > 0 && activity) {
    const total = received.reduce((sum, tx) => sum + tx.amountCents, 0);
    return (
      <div className="flex flex-col items-center px-2 py-10 text-center" role="status">
        <span className="flex size-14 items-center justify-center rounded-full bg-success-50 text-success-700">
          <Icon name="check" className="size-7" />
        </span>
        <h2 className="mt-4 text-xl font-semibold text-ink-900">Deposit received</h2>
        <p className="mt-1.5 max-w-sm text-[15px] text-ink-700">
          <span className="tabular font-semibold">{money(total)}</span> is in your wallet. Available now:{" "}
          <span className="tabular font-semibold">{money(activity.summary.availableCents)}</span>.
        </p>
        <div className="mt-6 flex w-full max-w-sm flex-col gap-2">
          {query.product ? (
            <ButtonLink href={`/app/products/${encodeURIComponent(query.product)}/invest`}>Back to invest</ButtonLink>
          ) : (
            <ButtonLink href="/app/explore">Find a product</ButtonLink>
          )}
          <ButtonLink href="/app/wallet" variant="secondary">
            Back to wallet
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div data-step="address" className="space-y-5">
      {/* What is being sent, with the way to change it beside it: one back link on the screen, not two. */}
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 className="text-xl font-semibold text-ink-900">Send {coin}</h2>
        <button type="button" onClick={onChange} className="-mr-2 inline-flex h-11 items-center rounded-full px-2 text-sm font-semibold text-navy-700 underline-offset-4 hover:underline">
          Change
        </button>
      </div>

      <div role="note" className="flex gap-3 rounded-xl border border-caution-700/20 bg-caution-50 px-4 py-3 text-sm text-caution-700">
        <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
        <p>
          Send only <strong>{coin}</strong> to this address. Other coins or networks may be lost.
        </p>
      </div>

      <section aria-label={`Your ${coin} address`} className="rounded-2xl border border-sand-200 p-5">
        <p className="label-mono text-ink-400">Your {address.asset} address</p>
        <div className="sm:flex sm:items-start sm:gap-6">
          <div className="min-w-0 flex-1">
            <AddressText id="deposit-address" value={address.address} className="mt-2" />
            <AddressCheckHint value={address.address} />
            <div className="mt-4">
              <CopyAddressButton value={address.address} targetId="deposit-address" label="Copy address" />
            </div>
          </div>
          {/* Always shown: beside the address on desktop, under Copy on a phone (for paying from a second device). */}
          <AddressQr
            value={address.address}
            label={`QR code for your ${coin} address`}
            className="mx-auto mt-5 block size-52 shrink-0 ring-1 ring-sand-200 sm:mx-0 sm:mt-2 sm:size-44"
          />
        </div>
        {address.memo && (
          <div className="mt-5 border-t border-sand-200 pt-4">
            <p className="text-sm font-medium text-ink-900">Memo</p>
            <p className="mt-0.5 text-[13px] text-ink-500 sm:text-xs">Your wallet must send this too, or we can&apos;t match the coins to you.</p>
            <p className="mt-2 font-mono text-base font-semibold break-all text-ink-900">{address.memo}</p>
            <CopyButton value={address.memo} label="Copy memo" className="mt-3" />
          </div>
        )}
      </section>

      {/* Right under the address: after sending, this is what people look for. */}
      <section aria-live="polite" aria-label="Your deposit" className="rounded-2xl bg-sand-50 px-5 py-4">
        {onTheWay.length > 0 ? (
          <ul className="space-y-2">
            {onTheWay.map((tx) => (
              <li key={tx.id} className="flex items-start gap-3 text-sm">
                <span className="mt-1 size-2.5 shrink-0 animate-pulse rounded-full bg-caution-700 motion-reduce:animate-none" aria-hidden="true" />
                <span>
                  <span className="font-semibold text-ink-900">
                    <span className="tabular">{money(tx.amountCents)}</span> on its way.
                  </span>{" "}
                  <span className="text-ink-700">{tx.crypto ? confirmationsText(tx.crypto) : "Waiting for the blockchain"}.</span>
                </span>
              </li>
            ))}
          </ul>
        ) : waitedTooLong ? (
          <p className="text-sm text-ink-700">
            Nothing has arrived yet. Check you sent it on {networkName(address.network)}. Sent it?{" "}
            <Link href={`mailto:${brand.supportEmail}`} className="font-semibold text-navy-700 underline underline-offset-4">
              Contact us
            </Link>{" "}
            with the transaction ID (also called TXID or hash) from your wallet or exchange.
          </p>
        ) : (
          <p className="flex items-center gap-3 text-sm text-ink-700">
            <span className="size-4 shrink-0 animate-spin rounded-full border-2 border-ink-900/15 border-t-navy-900 motion-reduce:animate-none" aria-hidden="true" />
            Waiting for your coins. This screen updates by itself.
          </p>
        )}
      </section>

      <ul className="space-y-1.5 text-sm text-ink-700">
        {query.needCents && (
          <li>
            Send at least <span className="tabular font-semibold">{coins(query.needCents, address.asset)}</span> to cover the difference.
          </li>
        )}
        <li>
          Send at least <span className="tabular font-semibold">{coins(address.minDepositCents, address.asset)}</span> ({money(address.minDepositCents)}). A smaller
          amount may not be added to your balance.
        </li>
        {option && <li>Usually arrives in about {option.typicalMinutes} minutes. You can leave this screen: we&apos;ll let you know.</li>}
        <li>Whatever arrives is added to your Available balance, 1 coin = $1.00.</li>
      </ul>
    </div>
  );
}
