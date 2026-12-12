"use client";

import { useNewAddressForm } from "@/hooks/wallet/useWalletScreens";
import { addressHint, assetsIn, networkName } from "@/lib/wallet/crypto";
import { formatWhen } from "@/lib/wallet/format";
import type { DepositOption } from "@/types/wallet";
import { ButtonLink, ChoiceCard, Field, FormError, Icon, StickyActionBar, SubmitButton, TextInput, errorProps } from "@/components/ui";
import { SmsCodeStep } from "./SmsCodeStep";

/**
 * Add a withdrawal address (flow F10): a name, coin, network and the address,
 * checked as it is typed or pasted, then an SMS code. The new address can be
 * used as soon as it is confirmed; one new address every 4 hours.
 */
export function AddressForm({ options, doneHref, doneLabel }: { options: DepositOption[]; doneHref: string; doneLabel: string }) {
  const {
    open,
    label,
    setLabel,
    asset,
    pickAsset,
    network,
    pickNetwork,
    networks,
    address,
    setAddress,
    touch,
    liveProblem,
    fields,
    error,
    adding,
    confirming,
    pendingId,
    saved,
    submit,
    submitCode,
    backToDetails,
  } = useNewAddressForm(options);

  if (saved) {
    return (
      <div className="flex flex-col items-center px-2 py-10 text-center" role="status">
        <span className="flex size-14 items-center justify-center rounded-full bg-success-50 text-success-700">
          <Icon name="check" className="size-7" />
        </span>
        <h2 className="mt-4 text-xl font-semibold text-ink-900">Address saved</h2>
        <p className="mt-1.5 max-w-sm text-[15px] text-ink-700">
          {saved.status === "ready"
            ? `You can withdraw to ${saved.label} now.`
            : `You can withdraw to ${saved.label} from ${formatWhen(saved.readyAt)}. This keeps your money safe.`}
        </p>
        <ButtonLink href={doneHref} className="mt-6 w-full max-w-sm">
          {doneLabel}
        </ButtonLink>
      </div>
    );
  }

  if (pendingId) {
    return (
      <SmsCodeStep
        id="address-code"
        what="this address"
        submitLabel="Save address"
        busy={confirming}
        error={error}
        onSubmit={(code) => void submitCode(code)}
        onBack={backToDetails}
      />
    );
  }

  if (open.length === 0) {
    return (
      <FormError>Withdrawals are paused on every network right now, so new addresses can&apos;t be added. Please try again later.</FormError>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <p className="flex gap-3 rounded-xl border border-caution-700/20 bg-caution-50 px-4 py-3 text-sm text-caution-700">
        <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
        Use a wallet you control. We can&apos;t get coins back from an address that isn&apos;t yours.
      </p>

      {error && <FormError>{error}</FormError>}

      <Field id="address-label" label="Name for this address" hint="For example, My Trust Wallet" error={fields.label}>
        <TextInput id="address-label" maxLength={40} value={label} onChange={(e) => setLabel(e.target.value)} className="text-base" {...errorProps("address-label", fields.label)} />
      </Field>

      <div>
        <p id="address-asset-label" className="text-[13px] font-medium text-ink-900">
          Coin
        </p>
        <div role="radiogroup" aria-labelledby="address-asset-label" className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {assetsIn(open).map((a) => (
            <ChoiceCard key={a} name="address-asset" checked={asset === a} onChange={() => pickAsset(a)} title={a} detail={a === "USDT" ? "Tether" : "USD Coin"} />
          ))}
        </div>
        {fields.asset && <p className="mt-2 text-[13px] font-medium text-danger-700">{fields.asset}</p>}
      </div>

      <div>
        <p id="address-network-label" className="text-[13px] font-medium text-ink-900">
          Network
        </p>
        <p className="mt-1 text-xs text-ink-500">The network your wallet receives {asset ?? "coins"} on. It must match, or the coins may be lost.</p>
        <div role="radiogroup" aria-labelledby="address-network-label" className="mt-2 space-y-2">
          {networks.map((o) => (
            <ChoiceCard key={o.network} name="address-network" checked={network === o.network} onChange={() => pickNetwork(o.network)} title={networkName(o.network)} />
          ))}
        </div>
        {fields.network && <p className="mt-2 text-[13px] font-medium text-danger-700">{fields.network}</p>}
      </div>

      <Field
        id="address-value"
        label="Withdrawal address"
        hint={network ? addressHint(network) : undefined}
        error={fields.address ?? liveProblem ?? undefined}
      >
        <TextInput
          id="address-value"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          onBlur={touch}
          onPaste={touch}
          className="tabular text-base"
          {...errorProps("address-value", fields.address ?? liveProblem ?? undefined)}
        />
      </Field>

      <StickyActionBar>
        <SubmitButton busy={adding} busyLabel="Sending a code…">
          Text me a code
        </SubmitButton>
      </StickyActionBar>
    </form>
  );
}
