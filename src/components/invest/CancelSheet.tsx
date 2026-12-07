"use client";

import { FormError, Sheet } from "@/components/ui";

/**
 * "Cancel this investment?" (flow F7): what comes back, and the two choices.
 * Used on the success screen and on the investment page.
 */
export function CancelSheet({
  open,
  amount,
  pending,
  canCancel,
  error,
  onKeep,
  onConfirm,
}: {
  open: boolean;
  /** The amount coming back, formatted. */
  amount: string;
  pending: boolean;
  canCancel: boolean;
  error: string | null;
  onKeep: () => void;
  onConfirm: () => void;
}) {
  return (
    <Sheet
      open={open}
      onClose={onKeep}
      title="Cancel this investment?"
      footer={
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending || !canCancel}
            className="inline-flex h-12 w-full items-center justify-center rounded-full bg-navy-900 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-navy-700 disabled:cursor-wait disabled:opacity-80"
          >
            {pending ? "Cancelling…" : "Cancel investment"}
          </button>
          <button
            type="button"
            onClick={onKeep}
            className="inline-flex h-12 w-full items-center justify-center rounded-full border border-ink-900/15 px-6 text-[15px] font-semibold text-ink-900 hover:border-ink-900/40"
          >
            Keep investment
          </button>
        </div>
      }
    >
      <div className="space-y-3 text-left">
        {error && <FormError>{error}</FormError>}
        <p className="text-[15px] text-ink-700">
          You&apos;ll get back <span className="tabular font-semibold text-ink-900">{amount}</span>. No fees.
        </p>
        <p className="text-sm text-ink-500">It goes straight back to your Available balance.</p>
      </div>
    </Sheet>
  );
}
