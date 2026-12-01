"use client";

import Link from "next/link";
import { brand } from "@/data/site";
import { useNow } from "@/hooks/shared/useNow";
import { useWalletActivity } from "@/hooks/wallet/useWallet";
import { useDepositFlow } from "@/hooks/wallet/useWalletScreens";
import { formatCents } from "@/lib/utils/format";
import { assetsIn, coinOn, networkName, networksFor } from "@/lib/wallet/crypto";
import { NOTHING_ARRIVED_AFTER_MS, depositUpdates, type DepositQuery } from "@/lib/wallet/deposit";
import { confirmationsText } from "@/lib/wallet/format";
import type { DepositAddress, DepositOption } from "@/types/wallet";
import { ButtonLink, CopyButton, EmptyState, FormError, Icon, StickyActionBar } from "@/components/ui";
import { cn } from "@/lib/utils/cn";
import { AddressQr } from "./AddressQr";

/** A whole number of coins with cents only when needed: "10 USDT", "350.50 USDT". */
const coins = (cents: number, asset: string) =>
  `${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })} ${asset}`;

function Choice({
  name,
  checked,
  disabled,
  onChange,
  title,
  detail,
  aside,
}: {
  name: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  title: string;
  detail?: string;
  aside?: string;
}) {
  return (
    <label
      className={cn(
        "flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors",
        checked ? "border-pine-900 bg-pine-50" : "border-ink-900/15 hover:border-ink-900/40",
        disabled && "cursor-not-allowed opacity-60 hover:border-ink-900/15",
      )}
    >
      <input type="radio" name={name} checked={checked} disabled={disabled} onChange={onChange} className="size-5 accent-pine-900" />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium text-ink-900">{title}</span>
        {detail && <span className="mt-0.5 block text-xs text-ink-500">{detail}</span>}
      </span>
      {aside && <span className="shrink-0 text-xs font-semibold text-ink-500">{aside}</span>}
    </label>
  );
}

/**
 * Deposit (flow F6): pick the coin and network, then the investor's own
 * address with a Copy button and a warning about the network. While the
 * address is on screen, the balance and latest movements refresh every 15
 * seconds, so the deposit shows as on its way and then received.
 */
export function DepositFlow({ currency, options, query }: { currency: string; options: DepositOption[]; query: DepositQuery }) {
  const { paused, asset, network, option, address, shownAt, error, pending, pickAsset, pickNetwork, showAddress, changeCoin } = useDepositFlow(options);

  if (paused || !asset || !network) {
    return (
      <EmptyState icon="clock" title="Deposits are paused" action={<ButtonLink href="/app/wallet" variant="secondary">Back to wallet</ButtonLink>}>
        We&apos;ve paused deposits for a short while. Your money is safe. Please try again later.
      </EmptyState>
    );
  }

  if (address && shownAt) {
    return (
      <DepositAddressView
        address={address}
        option={option}
        currency={currency}
        query={query}
        shownAt={shownAt}
        onBack={changeCoin}
      />
    );
  }

  return (
    <div className="space-y-6">
      {query.needCents && (
        <p className="rounded-xl bg-sand-50 px-4 py-3 text-sm text-ink-700">
          You need <span className="tabular font-semibold">{formatCents(query.needCents, currency)}</span> more to invest. Deposit at least that much.
        </p>
      )}

      <fieldset>
        <legend className="text-[13px] font-medium text-ink-900">Coin</legend>
        <p className="mt-1 text-xs text-ink-500">1 coin adds $1.00 to your balance.</p>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {assetsIn(options).map((a) => {
            const open = networksFor(options, a).some((o) => o.depositsOpen);
            return (
              <Choice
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
        <legend className="text-[13px] font-medium text-ink-900">Network</legend>
        <p className="mt-1 text-xs text-ink-500">Pick the network your wallet or exchange will send on.</p>
        <div className="mt-2 space-y-2">
          {networksFor(options, asset).map((o) => (
            <Choice
              key={o.network}
              name="deposit-network"
              checked={network === o.network}
              disabled={!o.depositsOpen}
              onChange={() => pickNetwork(o.network)}
              title={networkName(o.network)}
              detail={`Usually arrives in about ${o.typicalMinutes} minute${o.typicalMinutes === 1 ? "" : "s"} · smallest deposit ${coins(o.minDepositCents, o.asset)}`}
              aside={o.depositsOpen ? undefined : "Paused"}
            />
          ))}
        </div>
      </fieldset>

      {error && <FormError>{error}</FormError>}

      <StickyActionBar>
        <button
          type="button"
          onClick={showAddress}
          disabled={pending || !option?.depositsOpen}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-pine-900 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-pine-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Getting your address…" : `Show my ${asset} address`}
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
  onBack,
}: {
  address: DepositAddress;
  option: DepositOption | undefined;
  currency: string;
  query: DepositQuery;
  shownAt: string;
  onBack: () => void;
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
    <div className="space-y-5">
      <button type="button" onClick={onBack} className="-ml-2 inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-ink-500 hover:text-ink-900">
        <Icon name="arrowRight" className="size-4 rotate-180" />
        Change coin or network
      </button>

      <div role="note" className="flex gap-3 rounded-xl border border-caution-700/20 bg-caution-50 px-4 py-3 text-sm text-caution-700">
        <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
        <p>
          Send only <strong>{coin}</strong> to this address. Other coins or networks may be lost.
        </p>
      </div>

      <section aria-labelledby="deposit-address-title" className="rounded-2xl border border-sand-200 p-5">
        <h2 id="deposit-address-title" className="label-mono text-ink-400">
          Your {address.asset} address · {networkName(address.network)}
        </h2>
        <div className="sm:flex sm:items-start sm:gap-6">
          <div className="min-w-0 flex-1">
            <p className="tabular mt-2 text-lg font-semibold break-all text-ink-900 select-all">{address.address}</p>
            <CopyButton value={address.address} label="Copy address" variant="primary" className="mt-4 w-full sm:w-auto" />
          </div>
          {/* Desktop: scan it with the phone that holds the coins. */}
          <AddressQr value={address.address} label={`QR code for your ${coin} address`} className="mt-2 hidden shrink-0 ring-1 ring-sand-200 sm:block" />
        </div>
        {/* Phone: Copy comes first; the code is there for paying from a second device. */}
        <details className="group mt-3 sm:hidden">
          <summary className="inline-flex h-11 cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-pine-700 [&::-webkit-details-marker]:hidden">
            <Icon name="chevronRight" className="size-4 transition-transform group-open:rotate-90" />
            <span className="group-open:hidden">Show QR code</span>
            <span className="hidden group-open:inline">Hide QR code</span>
          </summary>
          <AddressQr value={address.address} label={`QR code for your ${coin} address`} className="mx-auto mt-2 size-56 ring-1 ring-sand-200" />
        </details>
        {address.memo && (
          <div className="mt-5 border-t border-sand-200 pt-4">
            <p className="text-sm font-medium text-ink-900">Memo</p>
            <p className="mt-0.5 text-xs text-ink-500">Your wallet must send this too, or we can&apos;t match the coins to you.</p>
            <p className="tabular mt-2 text-base font-semibold break-all text-ink-900">{address.memo}</p>
            <CopyButton value={address.memo} label="Copy memo" className="mt-3" />
          </div>
        )}
      </section>

      <ul className="space-y-1.5 text-sm text-ink-700">
        {query.needCents && (
          <li>
            Send at least <span className="tabular font-semibold">{coins(query.needCents, address.asset)}</span> to cover the difference.
          </li>
        )}
        <li>
          The smallest deposit is <span className="tabular font-semibold">{coins(address.minDepositCents, address.asset)}</span> ({money(address.minDepositCents)}).
        </li>
        {option && <li>Usually arrives in about {option.typicalMinutes} minutes. You can leave this screen: we&apos;ll let you know.</li>}
        <li>Whatever arrives is added to your Available balance, 1 coin = $1.00.</li>
      </ul>

      <section aria-live="polite" className="rounded-2xl bg-sand-50 px-5 py-4">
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
            <Link href={`mailto:${brand.supportEmail}`} className="font-semibold text-pine-700 underline underline-offset-4">
              Contact us
            </Link>{" "}
            with the transaction ID.
          </p>
        ) : (
          <p className="flex items-center gap-3 text-sm text-ink-700">
            <span className="size-4 shrink-0 animate-spin rounded-full border-2 border-ink-900/15 border-t-pine-900 motion-reduce:animate-none" aria-hidden="true" />
            Waiting for your coins. This screen updates by itself.
          </p>
        )}
      </section>
    </div>
  );
}
