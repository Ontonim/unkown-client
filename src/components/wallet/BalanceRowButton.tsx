"use client";

import { useDisclosure } from "@/hooks/ui/useUi";
import { Icon, Sheet } from "@/components/ui";

/** One part of the balance. Tapping it opens a short sheet saying what it is. */
export function BalanceRowButton({ label, value, note, explain }: { label: string; value: string; note: string | null; explain: string }) {
  const { open, show, hide } = useDisclosure();

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-haspopup="dialog"
        className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-sand-50/60"
      >
        <span className="min-w-0">
          <span className="block text-sm font-medium text-ink-900">{label}</span>
          {note && <span className="mt-0.5 block text-xs text-ink-500">{note}</span>}
        </span>
        <span className="flex items-center gap-2">
          <span className="tabular text-sm font-semibold text-ink-900">{value}</span>
          <Icon name="arrowRight" className="size-4 text-ink-400" />
        </span>
      </button>
      <Sheet open={open} onClose={hide} title={label}>
        <p className="tabular text-2xl font-semibold text-ink-900">{value}</p>
        <p className="mt-2 text-[15px] text-ink-700">{explain}</p>
      </Sheet>
    </>
  );
}
