"use client";

import { useAddressList } from "@/hooks/wallet/useWalletScreens";
import { coinOn } from "@/lib/wallet/crypto";
import { formatWhen } from "@/lib/wallet/format";
import { newAddressHref } from "@/lib/wallet/withdraw";
import type { WithdrawalAddress } from "@/types/wallet";
import { ButtonLink, EmptyState, FormError, Sheet } from "@/components/ui";

/** Saved withdrawal addresses (flow F10): each with its status, and Remove behind a confirmation. */
export function AddressList({ initial }: { initial: WithdrawalAddress[] }) {
  const { addresses, removing, error, pending, askRemove, cancelRemove, confirmRemove } = useAddressList(initial);

  if (addresses.length === 0) {
    return (
      <EmptyState icon="wallet" title="No withdrawal addresses yet" action={<ButtonLink href={newAddressHref("addresses")}>Add a withdrawal address</ButtonLink>}>
        Save the crypto wallet you want your money sent to. You confirm it with a code, and it is ready right away. You can add one new address every 4 hours.
      </EmptyState>
    );
  }

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-sand-200 border-y border-sand-200">
        {addresses.map((a) => (
          <li key={a.id} className="flex items-start gap-3 py-4">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-medium text-ink-900">{a.label}</p>
              <p className="mt-0.5 text-xs text-ink-500">{coinOn(a.asset, a.network)}</p>
              <p className="tabular mt-1 text-xs break-all text-ink-700">{a.address}</p>
              <p className={a.status === "ready" ? "mt-1.5 text-xs font-semibold text-success-700" : "mt-1.5 text-xs font-semibold text-caution-700"} suppressHydrationWarning>
                {a.status === "ready" ? "Ready" : `Ready from ${formatWhen(a.readyAt)}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => askRemove(a)}
              className="h-11 shrink-0 rounded-full px-3 text-sm font-semibold text-danger-700 hover:bg-danger-50"
            >
              Remove<span className="sr-only"> {a.label}</span>
            </button>
          </li>
        ))}
      </ul>

      <ButtonLink href={newAddressHref("addresses")} variant="secondary" className="w-full sm:w-auto">
        Add a withdrawal address
      </ButtonLink>

      <Sheet
        open={removing !== null}
        onClose={cancelRemove}
        title="Remove this address?"
        footer={
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <button
              type="button"
              onClick={confirmRemove}
              disabled={pending}
              className="inline-flex h-12 w-full items-center sm:flex-1 justify-center rounded-full bg-danger-700 px-6 text-[15px] font-semibold text-white disabled:opacity-70"
            >
              {pending ? "Removing…" : "Remove address"}
            </button>
            <button type="button" onClick={cancelRemove} className="inline-flex h-12 w-full items-center sm:flex-1 justify-center rounded-full border border-ink-900/20 px-6 text-[15px] font-semibold text-ink-900">
              Keep it
            </button>
          </div>
        }
      >
        {removing && (
          <div className="space-y-3">
            {error && <FormError>{error}</FormError>}
            <p className="text-[15px] text-ink-700">
              You won&apos;t be able to withdraw to <strong>{removing.label}</strong> any more. Withdrawals already on their way still arrive.
            </p>
            <p className="text-[15px] text-ink-700">To use it again later, you&apos;ll add it again with a code.</p>
          </div>
        )}
      </Sheet>
    </div>
  );
}
